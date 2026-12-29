import CubbiCore
import SwiftUI

@main
struct CubbiApp: App {
    var body: some Scene {
        WindowGroup {
            if let url = AppConfiguration.baseURL {
                CubbiRoot(baseURL: url)
            } else {
                VStack(spacing: 12) {
                    Image(systemName: "exclamationmark.triangle")
                        .font(.largeTitle)
                    Text("Configuração indisponível")
                        .font(.headline)
                    Text("Verifique a configuração do servidor.")
                        .foregroundStyle(.secondary)
                }
                .padding()
            }
        }
    }
}

private enum AppConfiguration {
    static var baseURL: URL? {
        #if DEBUG
        if let override = ProcessInfo.processInfo.environment["CUBBI_API_URL"],
           let url = validated(override) { return url }
        #endif
        guard let raw = Bundle.main.object(forInfoDictionaryKey: "CubbiAPIURL") as? String else { return nil }
        return validated(raw)
    }

    private static func validated(_ raw: String) -> URL? {
        guard let url = URL(string: raw), url.scheme == "https", url.host != nil,
              url.user == nil, url.password == nil, url.query == nil, url.fragment == nil
        else { return nil }
        return url
    }
}

@MainActor
private struct CubbiRoot: View {
    @State private var api: APIClient
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var auth: AuthViewModel
    @StateObject private var scope = InventoryScope()
    @State private var didRestore = false
    @State private var pendingVerification: DeepLink?
    @State private var confirmingSignOut = false
    @State private var signOutFailed = false

    init(baseURL: URL) {
        let api = APIClient(config: APIConfiguration(baseURL: baseURL))
        _api = State(initialValue: api)
        _auth = StateObject(wrappedValue: AuthViewModel(service: AuthService(api: api)))
    }

    var body: some View {
        Group {
            if auth.phase == .signedIn, let userID = auth.userID {
                if let repository = scope.repository, scope.owner == userID {
                    TabView {
                        InventoryHomeView(repository: repository)
                            .tabItem { Label("Início", systemImage: "house") }
                        settings
                            .tabItem { Label("Mais", systemImage: "ellipsis") }
                    }
                } else if let error = scope.error {
                    VStack(spacing: 12) {
                        Text("Não foi possível abrir seu inventário")
                            .font(.headline)
                        Text(error).foregroundStyle(.secondary)
                        Button("Tentar novamente") { Task { await scope.open(userID: userID, api: api) } }
                        Button("Sair", role: .destructive) { confirmingSignOut = true }
                            .disabled(auth.pending)
                    }
                    .padding()
                } else {
                    ProgressView("Abrindo seus dados…")
                }
            } else {
                AuthFlowView(model: auth)
            }
        }
        .tint(Color(red: 10.0 / 255, green: 74.0 / 255, blue: 68.0 / 255))
        .task {
            guard !didRestore else { return }
            didRestore = true
            await auth.restore()
        }
        .onOpenURL { url in handle(url) }
        .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
            if let url = activity.webpageURL { handle(url) }
        }
        .task(id: auth.phase) {
            if auth.phase == .signedIn || auth.phase == .onboarding { pendingVerification = nil }
            await verifyPendingLink()
        }
        .onChange(of: auth.pending) { pending in
            if !pending { Task { await verifyPendingLink() } }
        }
        .onChange(of: scenePhase) { phase in
            if phase == .active && auth.phase == .signedIn { Task { await auth.refreshSession() } }
        }
        .confirmationDialog("Sair da conta?", isPresented: $confirmingSignOut, titleVisibility: .visible) {
            Button("Sair", role: .destructive) { Task { await signOut() } }
            Button("Cancelar", role: .cancel) {}
        }
        .alert("Não foi possível sair", isPresented: $signOutFailed) { Button("OK", role: .cancel) {} }
        .task(id: auth.phase == .signedIn ? auth.userID : nil) {
            if auth.phase == .signedIn, let userID = auth.userID {
                await scope.open(userID: userID, api: api)
            } else {
                await scope.purge()
            }
        }
    }

    private func handle(_ url: URL) {
        guard auth.phase == .signedOut || auth.phase == .booting,
              case let .emailVerification(email, code)? = DeepLink.parse(url) else { return }
        pendingVerification = .emailVerification(email: email, code: code)
        Task { await verifyPendingLink() }
    }

    private func verifyPendingLink() async {
        guard auth.phase == .signedOut, !auth.pending,
              case let .emailVerification(email, code)? = pendingVerification else { return }
        pendingVerification = nil
        await auth.handleEmailLink(email: email, code: code)
    }

    private var settings: some View {
        NavigationStack {
            List {
                Section("Conta") {
                    Button("Sair da conta", role: .destructive) { confirmingSignOut = true }
                        .disabled(auth.pending)
                }
            }
            .navigationTitle("Mais")
        }
    }

    private func signOut() async {
        guard !auth.pending else { return }
        await auth.signOut()
        if auth.userID == nil { await scope.purge() }
        else { signOutFailed = true }
    }
}

@MainActor
private final class InventoryScope: ObservableObject {
    @Published private(set) var repository: NodeRepository?
    @Published private(set) var owner: String?
    @Published private(set) var error: String?
    private var revision: UInt64 = 0
    private var openingStore: Task<NodeStore, Error>?
    private var cleanupTask: Task<Void, Never>?

    func open(userID: String, api: APIClient) async {
        if owner == userID, repository != nil { return }
        revision &+= 1
        let opening = revision
        let cleanup = beginCleanup()
        await cleanup.value
        guard opening == revision, !Task.isCancelled else { return }
        do {
            let directory = try FileManager.default.url(for: .applicationSupportDirectory,
                in: .userDomainMask, appropriateFor: nil, create: true)
                .appendingPathComponent("CubbiInventory", isDirectory: true)
            let generation = await api.sessionGeneration
            try await api.validateSession(accountID: userID, generation: generation)
            guard opening == revision, !Task.isCancelled else { return }
            let creation = Task.detached(priority: .userInitiated) {
                try NodeStore(accountID: userID, directory: directory)
            }
            openingStore = creation
            let store = try await creation.value
            guard opening == revision else { return }
            openingStore = nil
            do { try await api.validateSession(accountID: userID, generation: generation) }
            catch { try? await store.invalidate(); return }
            guard opening == revision, !Task.isCancelled else {
                try? await store.invalidate()
                return
            }
            let remote = NodeRemote(api: api, expectedGeneration: generation)
            repository = NodeRepository(store: store, remote: remote)
            owner = userID
        } catch {
            if opening == revision {
                openingStore = nil
                self.error = "Verifique o armazenamento do dispositivo e tente novamente."
            }
        }
    }

    func purge() async {
        revision &+= 1
        await beginCleanup().value
    }

    private func beginCleanup() -> Task<Void, Never> {
        let previousCleanup = cleanupTask
        let old = repository
        let pending = openingStore
        openingStore = nil
        repository = nil
        owner = nil
        error = nil
        let cleanup = Task {
            await previousCleanup?.value
            if let old { try? await old.invalidate() }
            if let pending, let store = try? await pending.value { try? await store.invalidate() }
        }
        cleanupTask = cleanup
        return cleanup
    }
}
