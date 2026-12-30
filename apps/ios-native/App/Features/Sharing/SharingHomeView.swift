import CubbiCore
import SwiftUI

struct SharingHomeView: View {
    let api: APIClient
    let generation: UInt64
    let userID: String
    let repository: NodeRepository
    let pendingInviteCode: String?
    let onPreviewPresented: (String) -> Void
    let onAddItem: (() -> Void)?
    @Environment(\.scenePhase) private var scenePhase
    @State private var shares: ShareList?
    @State private var invites: [ShareInvitePreview] = []
    @State private var loans: LoanList?
    @State private var owned = true
    @State private var loading = false
    @State private var failure = false
    @State private var create = false
    @State private var showJoin = false
    @State private var previewCode: String?
    @State private var path: [String] = []
    @State private var consumedInvite: String?

    init(api: APIClient, generation: UInt64, userID: String, repository: NodeRepository, pendingInviteCode: String? = nil, onPreviewPresented: @escaping (String) -> Void = { _ in }, onAddItem: (() -> Void)? = nil) {
        self.api = api
        self.generation = generation
        self.userID = userID
        self.repository = repository
        self.pendingInviteCode = pendingInviteCode
        self.onPreviewPresented = onPreviewPresented
        self.onAddItem = onAddItem
    }

    private var service: SharingService { SharingService(api: api, generation: generation) }

    var body: some View {
        NavigationStack(path: $path) {
            List {
                Picker("Compartilhamentos", selection: $owned) {
                    Text("Meus").tag(true)
                    Text("Recebidos").tag(false)
                }
                .pickerStyle(.segmented)
                Section {
                    if loading { ProgressView() }
                    if failure {
                        Button("Não foi possível carregar. Tentar novamente") { Task { await load() } }
                    }
                    if let shares {
                        let visible = owned ? shares.owned : shares.joined
                        if visible.isEmpty { Text("Nenhum ambiente compartilhado").foregroundStyle(.secondary) }
                        ForEach(visible) { share in
                            NavigationLink(value: share.id) {
                                VStack(alignment: .leading, spacing: 5) {
                                    Text(share.title).font(.headline)
                                    Text("\(share.roomsCount) ambientes · \(share.itemsCount) itens").font(.caption).foregroundStyle(.secondary)
                                    Text(shareRoleTitle(share.role)).font(.caption).foregroundStyle(CubbiColors.primary)
                                }
                            }
                        }
                    }
                } header: { Text(owned ? "Criados por mim" : "Compartilhados comigo") }
                Section("Convites") {
                    if invites.isEmpty { Text("Nenhum convite pendente").foregroundStyle(.secondary) }
                    ForEach(invites) { invite in
                        Button { previewCode = invite.code } label: {
                            VStack(alignment: .leading) {
                                Text(invite.share.title).font(.headline)
                                Text(invite.inviter.name).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                    Button("Entrar com código") { showJoin = true }
                }
                Section("Empréstimos") {
                    NavigationLink {
                        LoansHomeView(api: api, generation: generation, repository: repository)
                    } label: {
                        VStack(alignment: .leading) {
                            Text("Meus empréstimos")
                            if let loans {
                                Text("\(loans.lent.filter { $0.status != .returned }.count) emprestados · \(loans.borrowed.filter { $0.status != .returned }.count) recebidos")
                                    .font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Compartilhar")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    if let onAddItem {
                        Menu {
                            Button(action: onAddItem) { Label("Adicionar item", systemImage: "plus.circle") }
                            Button { create = true } label: { Label("Compartilhar ambiente", systemImage: "person.2") }.disabled(shares == nil)
                        } label: { Image(systemName: "plus") }
                        .accessibilityLabel("Adicionar item ou compartilhar ambiente")
                    } else {
                        Button { create = true } label: { Image(systemName: "plus") }
                            .disabled(shares == nil)
                            .accessibilityLabel("Compartilhar ambiente")
                    }
                }
            }
            .navigationDestination(for: String.self) { id in
                ShareDetailView(service: service, shareID: id, userID: userID)
            }
            .sheet(isPresented: $create) {
                CreateShareView(service: service, repository: repository, unavailable: Set((shares?.owned ?? []).map(\.nodeId) + (shares?.joined ?? []).map(\.nodeId))) { share in
                    create = false
                    path.append(share.id)
                    Task { await load() }
                }
            }
            .sheet(isPresented: $showJoin) {
                JoinCodeView { code in
                    showJoin = false
                    previewCode = code
                }
            }
            .sheet(isPresented: Binding(get: { previewCode != nil }, set: { if !$0 { previewCode = nil } })) {
                if let previewCode {
                    InvitePreviewView(service: service, code: previewCode) { share in
                        self.previewCode = nil
                        if let share { path.append(share.id) }
                        Task { await load() }
                    }
                    .onAppear {
                        if previewCode == pendingInviteCode { onPreviewPresented(previewCode) }
                    }
                }
            }
            .task { await load() }
            .task(id: pendingInviteCode) { consumeLink() }
            .refreshable { await load() }
            .onChange(of: scenePhase) { phase in
                if phase == .active { Task { await load() } }
                if phase == .background {
                    shares = nil
                    invites = []
                    loans = nil
                }
            }
            .onChange(of: path) { value in if value.isEmpty { Task { await load() } } }
        }
    }

    private func consumeLink() {
        guard let pendingInviteCode, pendingInviteCode != consumedInvite,
              let code = DeepLink.inviteCode(pendingInviteCode) else { return }
        consumedInvite = pendingInviteCode
        previewCode = code
    }

    private func load() async {
        guard !loading else { return }
        loading = true
        failure = false
        defer { loading = false }
        async let a = service.shares()
        async let b = service.myInvites()
        async let c = LoansService(api: api, generation: generation).loans()
        do {
            let result = try await a
            guard !Task.isCancelled, scenePhase != .background else { return }
            shares = result
        } catch {
            shares = nil
            if !Task.isCancelled { failure = true }
        }
        do {
            let result = try await b
            if !Task.isCancelled, scenePhase != .background { invites = result.filter { $0.state == .pending } }
        } catch { invites = [] }
        do {
            let result = try await c
            if !Task.isCancelled, scenePhase != .background { loans = result }
        } catch { loans = nil }
    }
}

private struct CreateShareView: View {
    let service: SharingService
    let repository: NodeRepository
    let unavailable: Set<String>
    let done: (Share) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var roots: [NodeListItem] = []
    @State private var busy = false
    @State private var failed = false
    @State private var uncertainRoots: Set<String> = []
    @State private var confirmedShared: Set<String> = []

    var body: some View {
        NavigationStack {
            List {
                if busy { ProgressView() }
                if failed { Button("Não foi possível carregar. Tentar novamente") { Task { await reload() } } }
                if roots.isEmpty && !busy && !failed { Text("Nenhum ambiente disponível").foregroundStyle(.secondary) }
                if !uncertainRoots.isEmpty {
                    Text("Não foi possível confirmar a criação. Recarregue os compartilhamentos antes de continuar.").foregroundStyle(.secondary)
                    Button("Conferir compartilhamentos") { Task { await reconcile() } }.disabled(busy)
                }
                ForEach(roots.filter { !unavailable.contains($0.id) && !confirmedShared.contains($0.id) }) { root in
                    Button(root.title) { Task { await create(root.id) } }
                        .disabled(busy || uncertainRoots.contains(root.id))
                }
            }
            .navigationTitle("Compartilhar ambiente")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } } }
            .task { await reload() }
            .interactiveDismissDisabled(busy)
        }
    }

    private func reload() async {
        guard !busy else { return }
        busy = true
        failed = false
        defer { busy = false }
        do { roots = try await repository.refreshRoots() }
        catch { roots = []; failed = true }
    }
    private func create(_ id: String) async {
        guard !busy, !uncertainRoots.contains(id) else { return }
        busy = true
        defer { busy = false }
        do { done(try await service.createShare(nodeId: id)) }
        catch {
            if (error as? SharingLoanError) == .reconciliationRequired { uncertainRoots.insert(id) }
            else { failed = true }
        }
    }

    private func reconcile() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do {
            let list = try await service.shares()
            let all = list.owned + list.joined
            confirmedShared = Set(all.map(\.nodeId))
            if let found = all.first(where: { uncertainRoots.contains($0.nodeId) }) { done(found) }
        } catch { failed = true }
    }
}

private struct JoinCodeView: View {
    let done: (String) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var code = ""
    private var parsedCode: String? {
        if let valid = DeepLink.inviteCode(code) { return valid }
        guard case let .invite(value)? = DeepLink.parse(code.trimmingCharacters(in: .whitespacesAndNewlines)) else { return nil }
        return value
    }
    var body: some View {
        NavigationStack {
            Form {
                TextField("Código de convite", text: $code)
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                Button("Ver convite") {
                    if let valid = parsedCode { done(valid) }
                }
                .disabled(parsedCode == nil)
            }
            .navigationTitle("Entrar com código")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } } }
        }
    }
}

struct InvitePreviewView: View {
    let service: SharingService
    let code: String
    let done: (Share?) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var preview: ShareInvitePreview?
    @State private var busy = false
    @State private var failed = false

    var body: some View {
        NavigationStack {
            List {
                if busy { ProgressView() }
                if failed { Button("Não foi possível carregar o convite. Tentar novamente") { Task { await load() } } }
                if let preview {
                    Section(preview.share.title) {
                        Text("Convite de \(preview.inviter.name)")
                        Text(preview.role == .editor ? "Pode editar" : "Pode visualizar")
                        Text("\(preview.share.roomsCount) ambientes · \(preview.share.itemsCount) itens")
                        Text("\(preview.share.peopleCount) pessoas")
                        Text(inviteStateTitle(preview.state))
                        if preview.alreadyMember { Text("Você já participa deste ambiente.") }
                    }
                    if preview.state == .pending && !preview.alreadyMember {
                        Section {
                            Button("Aceitar convite") { Task { await accept() } }.disabled(busy)
                            Button("Recusar convite", role: .destructive) { Task { await decline() } }.disabled(busy)
                        }
                    }
                }
            }
            .navigationTitle("Convite")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() } } }
            .task { await load() }
            .interactiveDismissDisabled(busy)
        }
    }
    private func load() async {
        guard !busy else { return }
        busy = true
        failed = false
        preview = nil
        defer { busy = false }
        do { preview = try await service.previewInvite(code) }
        catch { failed = true }
    }
    private func accept() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do { done(try await service.acceptInvite(code)) }
        catch { preview = nil; failed = true }
    }
    private func decline() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do { try await service.declineInvite(code); done(nil) }
        catch { preview = nil; failed = true }
    }
}

func inviteStateTitle(_ state: ShareInviteState) -> String {
    switch state {
    case .pending: return CubbiLocalization.text("Pendente")
    case .accepted: return CubbiLocalization.text("Aceito")
    case .declined: return CubbiLocalization.text("Recusado")
    case .revoked: return CubbiLocalization.text("Revogado")
    case .expired: return CubbiLocalization.text("Expirado")
    }
}

func shareRoleTitle(_ role: ShareViewerRole) -> String {
    switch role {
    case .owner: return CubbiLocalization.text("Proprietário")
    case .editor: return CubbiLocalization.text("Editor")
    case .viewer: return CubbiLocalization.text("Visualizador")
    }
}
