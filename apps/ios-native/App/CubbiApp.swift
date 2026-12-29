import CubbiCore
import SwiftUI

@main
struct CubbiApp: App {
    @UIApplicationDelegateAdaptor(CubbiNotificationDelegate.self) private var notifications

    @MainActor init() {
        CubbiLaunchPerformance.startOnce()
        CubbiMetricCapture.startIfEnabled()
        Task { await CubbiMediaFiles.purgeOrphansAtStartup() }
    }

    var body: some Scene {
        WindowGroup {
            if let url = AppConfiguration.baseURL {
                CubbiRoot(baseURL: url, notifications: notifications)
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
                .onAppear { CubbiLaunchPerformance.finish(.failed) }
            }
        }
    }
}

private enum AppConfiguration {
    static var baseURL: URL? {
        #if DEBUG
        let environment = ProcessInfo.processInfo.environment
        if environment["CUBBI_UI_TEST_SCENARIO"] != nil {
            // A requested test scenario must never fall back to the production URL.
            guard let override = environment["CUBBI_API_URL"], let url = validated(override),
                  UITestHarness.isEnabled(config: APIConfiguration(baseURL: url)) else { return nil }
            return url
        }
        if let override = environment["CUBBI_API_URL"], let url = validated(override) { return url }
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
    @StateObject private var preferences: SettingsPreferencesModel
    @StateObject private var appUpdate: AppUpdateViewModel
    @ObservedObject private var notifications: CubbiNotificationDelegate
    @State private var inviteStore = PendingInviteStore()
    @State private var pendingInviteCode: String?
    @State private var selectedTab: NativeTab = .home
    @State private var externalNodeID: String?
    @StateObject private var scope = InventoryScope()
    @State private var didRestore = false
    @State private var pendingVerification: DeepLink?
    @State private var confirmingSignOut = false
    @State private var signOutFailed = false
    @State private var signingOut = false

    init(baseURL: URL, notifications: CubbiNotificationDelegate) {
        let config = APIConfiguration(baseURL: baseURL)
        #if DEBUG
        let api = UITestHarness.makeAPI(config: config) ?? APIClient(config: config, legacyMigration: LegacyExpoMigrationAppConfiguration.verifiedMigration(baseURL: baseURL))
        let defaults = UITestHarness.makePreferences(config: config) ?? .standard
        let invites = UITestHarness.makeInviteStore(config: config) ?? PendingInviteStore()
        #else
        let api = APIClient(config: config, legacyMigration: LegacyExpoMigrationAppConfiguration.verifiedMigration(baseURL: baseURL))
        let defaults = UserDefaults.standard
        let invites = PendingInviteStore()
        #endif
        _api = State(initialValue: api)
        _auth = StateObject(wrappedValue: AuthViewModel(service: AuthService(api: api), preferences: defaults))
        _preferences = StateObject(wrappedValue: SettingsPreferencesModel(api: api, preferences: defaults))
        _appUpdate = StateObject(wrappedValue: AppUpdateViewModel(api: api, defaults: defaults))
        _notifications = ObservedObject(wrappedValue: notifications)
        _inviteStore = State(initialValue: invites)
    }

    var body: some View {
        Group {
            if auth.phase == .signedIn, let userID = auth.userID {
                if let features = scope.features, scope.owner == userID {
                    SignedInTabs(features: features, preferences: preferences,
                                 selectedTab: $selectedTab, pendingInviteCode: pendingInviteCode,
                                 externalNodeID: $externalNodeID,
                                 consumeInvite: consumeInvite,
                                 signOut: { if !signingOut { confirmingSignOut = true } },
                                 beforeAccountDelete: { await revokeNotificationsBeforeExit() },
                                 accountDeleted: { Task { await scope.purge() } })
                    .id(userID)
                    .environmentObject(features)
                    .task { await features.refreshSummary() }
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
                    .onAppear { CubbiLaunchPerformance.finish(.failed) }
                } else {
                    ProgressView("Abrindo seus dados…")
                }
            } else {
                AuthFlowView(model: auth)
            }
        }
        .tint(CubbiColors.primary)
        .preferredColorScheme(preferences.colorScheme)
        .environment(\.locale, preferences.locale)
        .modifier(CubbiAppUpdateGate(model: appUpdate, language: preferences.resolvedLanguage))
        .task {
            guard !didRestore else { return }
            didRestore = true
            await preferences.applyAPIContext()
            await auth.restore()
            pendingInviteCode = try? await inviteStore.peek()
            if auth.phase == .signedIn, pendingInviteCode != nil { selectedTab = .sharing }
        }
        .onOpenURL { url in handle(url) }
        .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
            if let url = activity.webpageURL { handle(url) }
        }
        .task(id: auth.phase) {
            switch auth.phase {
            case .signedOut, .onboarding: CubbiLaunchPerformance.finish(.notApplicable)
            case .unavailable: CubbiLaunchPerformance.finish(.failed)
            case .signedIn, .booting: break
            }
            if auth.phase == .signedIn || auth.phase == .onboarding { pendingVerification = nil }
            await verifyPendingLink()
        }
        .onChange(of: selectedTab) { tab in
            if tab != .home { CubbiLaunchPerformance.finish(.notApplicable) }
        }
        .onChange(of: auth.pending) { pending in
            if !pending { Task { await verifyPendingLink() } }
        }
        .onChange(of: scenePhase) { phase in
            if phase == .background {
                CubbiLaunchPerformance.finish(.cancelled)
                scope.features?.cancelInventorySync()
            }
            if phase == .active { Task {
                await preferences.applyAPIContext()
                if auth.phase == .signedIn {
                    await auth.refreshSession()
                    scope.features?.requestInventorySync()
                    await activateNotifications()
                }
            } }
        }
        .onChange(of: preferences.language) { _ in Task { await activateNotifications() } }
        .confirmationDialog("Sair da conta?", isPresented: $confirmingSignOut, titleVisibility: .visible) {
            Button("Sair", role: .destructive) { Task { await signOut() } }
            Button("Cancelar", role: .cancel) {}
        }
        .alert("Não foi possível confirmar o encerramento completo", isPresented: $signOutFailed) { Button("OK", role: .cancel) {} }
        .onChange(of: notifications.pendingNodeID) { _ in Task { await routeNotification() } }
        .task(id: auth.phase == .signedIn ? auth.userID : nil) {
            if auth.phase == .signedIn, let userID = auth.userID {
                await scope.open(userID: userID, api: api)
                if pendingInviteCode != nil { selectedTab = .sharing }
                await activateNotifications()
                await routeNotification()
            } else {
                externalNodeID = nil
                selectedTab = .home
                if auth.phase != .booting { notifications.deactivateWithoutRevocation() }
                await scope.purge()
            }
        }
    }

    private func handle(_ url: URL) {
        guard let link = DeepLink.parse(url) else { return }
        switch link {
        case let .emailVerification(email, code):
            guard auth.phase == .signedOut || auth.phase == .booting else { return }
            pendingVerification = .emailVerification(email: email, code: code)
            Task { await verifyPendingLink() }
        case let .invite(code):
            Task {
                do {
                    try await inviteStore.save(code: code)
                    pendingInviteCode = code
                    if auth.phase == .signedIn { selectedTab = .sharing }
                } catch {
                    return
                }
            }
        }
    }

    private func consumeInvite(_ code: String) {
        Task {
            if (try? await inviteStore.consume(expected: code)) == true, pendingInviteCode == code {
                pendingInviteCode = nil
            }
        }
    }

    private func routeNotification() async {
        guard let id = notifications.pendingNodeID, let features = scope.features,
              auth.phase == .signedIn, auth.userID == features.accountID else { return }
        do {
            _ = try await features.repository.refreshDetails(for: id)
            try await api.validateSession(accountID: features.accountID, generation: features.generation)
            guard auth.userID == features.accountID, notifications.consumeNodeID(expected: id) else { return }
            selectedTab = .home
            externalNodeID = id
        } catch {
            _ = notifications.consumeNodeID(expected: id)
        }
    }

    private func verifyPendingLink() async {
        guard auth.phase == .signedOut, !auth.pending,
              case let .emailVerification(email, code)? = pendingVerification else { return }
        pendingVerification = nil
        await auth.handleEmailLink(email: email, code: code)
    }

    private func activateNotifications() async {
        guard auth.phase == .signedIn, !signingOut, let features = scope.features,
              features.accountID == auth.userID else { return }
        #if DEBUG
        if UITestHarness.isEnabled(config: api.config) { return }
        #endif
        await notifications.activate(api: api, accountID: features.accountID,
                                     generation: features.generation, language: preferences.resolvedLanguage)
    }

    private func revokeNotificationsBeforeExit() async {
        guard let features = scope.features, features.accountID == auth.userID else { return }
        do {
            try await notifications.revokeBeforeSignOut(api: api, accountID: features.accountID,
                                                        generation: features.generation)
        } catch {
            signOutFailed = true
        }
    }

    private func signOut() async {
        guard !auth.pending, !signingOut else { return }
        signingOut = true
        defer { signingOut = false }
        await revokeNotificationsBeforeExit()
        await auth.signOut()
        if auth.userID == nil {
            notifications.discardPendingNotification()
            await scope.purge()
            if auth.errorMessage != nil { signOutFailed = true }
        } else { signOutFailed = true }
    }

}

@MainActor
private final class InventoryScope: ObservableObject {
    @Published private(set) var repository: NodeRepository?
    @Published private(set) var features: NativeSessionFeatures?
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
            #if DEBUG
            let inMemory = UITestHarness.isEnabled(config: api.config)
            #else
            let inMemory = false
            #endif
            let creation = Task.detached(priority: .userInitiated) {
                if inMemory { return try NodeStore(accountID: userID) }
                return try NodeStore(accountID: userID, directory: directory)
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
            let repository = NodeRepository(store: store, remote: remote)
            self.repository = repository
            features = NativeSessionFeatures(api: api, accountID: userID, generation: generation, repository: repository)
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
        let oldFeatures = features
        let pending = openingStore
        openingStore = nil
        repository = nil
        features = nil
        owner = nil
        error = nil
        let cleanup = Task {
            await previousCleanup?.value
            await oldFeatures?.close()
            if let old { try? await old.invalidate() }
            if let pending, let store = try? await pending.value { try? await store.invalidate() }
        }
        cleanupTask = cleanup
        return cleanup
    }
}
