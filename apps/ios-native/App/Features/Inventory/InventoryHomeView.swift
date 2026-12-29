import CubbiCore
import SwiftUI

enum InventoryRoute: Hashable {
    case node(String)
    case environments
    case allItems
    case search(String?)
    case assistant
    case insights
}

struct InventoryHomeView: View {
    let repository: NodeRepository
    let refreshRevision: Int
    let externalNodeID: String?
    let onExternalNodeOpened: (String) -> Void
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var extrasRevision = 0
    @StateObject private var model: InventoryHomeModel
    @State private var path: [InventoryRoute] = []
    @State private var showEnvironmentEditor = false
    @State private var showItemEditor = false
    @State private var editingNode: Node?
    @State private var deletingNode: Node?
    @State private var alertMessage: String?

    init(repository: NodeRepository, refreshRevision: Int = 0,
         externalNodeID: String? = nil, onExternalNodeOpened: @escaping (String) -> Void = { _ in }) {
        self.repository = repository
        self.refreshRevision = refreshRevision
        self.externalNodeID = externalNodeID
        self.onExternalNodeOpened = onExternalNodeOpened
        _model = StateObject(wrappedValue: InventoryHomeModel(repository: repository))
    }

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    searchLink
                    assistantLink
                    environmentsSection
                    InventoryInsightsSummaryView(service: session.extras, onOpen: { path.append(.insights) })
                        .id("insights-\(extrasRevision)")
                    if model.recent?.isEmpty == false {
                        UpcomingRemindersView(service: session.extras, onOpenNode: { path.append(.node($0)) })
                            .id("reminders-\(extrasRevision)")
                    }
                    recentSection
                }
                .padding(20)
            }
            .background(CubbiColors.background)
            .navigationTitle("Cubbi")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button {
                        showItemEditor = true
                    } label: {
                        Image(systemName: "plus")
                    }
                    .accessibilityLabel("Adicionar item")
                    .accessibilityIdentifier("inventory.addItem")
                }
            }
            .navigationDestination(for: InventoryRoute.self) { route in
                switch route {
                case .node(let id):
                    NodeDetailView(id: id, repository: repository)
                case .environments:
                    InventoryCollectionView(repository: repository, kind: .environments)
                case .allItems:
                    InventoryCollectionView(repository: repository, kind: .items)
                case .search(let rootID):
                    InventorySearchView(repository: repository, initialRootID: rootID)
                case .assistant:
                    AssistantView(api: session.api, accountID: session.accountID,
                                  expectedGeneration: session.generation, onOpenNode: { path.append(.node($0)) })
                case .insights:
                    InventoryInsightsView(service: session.extras, onOpenNode: { path.append(.node($0)) })
                }
            }
            .refreshable { await reload() }
            .task { await model.load() }
            .task(id: externalNodeID) {
                guard let externalNodeID else { return }
                if path.last != .node(externalNodeID) { path.append(.node(externalNodeID)) }
                onExternalNodeOpened(externalNodeID)
            }
            .onChange(of: path) { value in
                if value.isEmpty { Task { await reload() } }
            }
            .onChange(of: refreshRevision) { _ in Task { await reload() } }
            .sheet(isPresented: $showEnvironmentEditor, onDismiss: refreshAfterEdit) {
                NodeEditorView(repository: repository, kind: .environment)
            }
            .fullScreenCover(isPresented: $showItemEditor, onDismiss: refreshAfterEdit) {
                NodeEditorView(repository: repository, kind: .item)
            }
            .sheet(isPresented: Binding(get: { editingNode != nil }, set: { if !$0 { editingNode = nil } }), onDismiss: refreshAfterEdit) {
                if let node = editingNode {
                    NodeEditorView(repository: repository, kind: node.parentId == nil ? .environment : .item, existing: node)
                }
            }
            .confirmationDialog("Excluir?", isPresented: Binding(
                get: { deletingNode != nil }, set: { if !$0 { deletingNode = nil } }
            ), titleVisibility: .visible, presenting: deletingNode) { node in
                Button("Excluir", role: .destructive) { Task { await delete(node) } }
                Button("Cancelar", role: .cancel) {}
            } message: { node in
                Text("Isso exclui \(node.title). Os objetos guardados nele também podem ser afetados.")
            }
            .alert("Não foi possível concluir", isPresented: Binding(
                get: { alertMessage != nil }, set: { if !$0 { alertMessage = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: { Text(alertMessage ?? "") }
        }
    }

    private var searchLink: some View {
        NavigationLink(value: InventoryRoute.search(nil)) {
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").font(.body.weight(.semibold))
                Text("Onde você guardou?")
                    .font(.body.weight(.medium))
                Spacer()
            }
            .foregroundStyle(CubbiColors.secondaryForeground)
            .padding(15)
            .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 16))
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("inventory.search")
    }

    private var assistantLink: some View {
        NavigationLink(value: InventoryRoute.assistant) {
            CubbiCard {
                HStack(spacing: 12) {
                    CubbiAssetImage(name: "bibi-oi", fallbackSystemImage: "sparkles")
                        .frame(width: 52, height: 52)
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Pergunte à Bibi").font(.headline)
                            .foregroundStyle(CubbiColors.foreground)
                        Text("Ela lembra onde você guardou cada coisa.")
                            .font(.subheadline)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                    Spacer()
                    Image(systemName: "chevron.right")
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
            }
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("inventory.assistant")
    }

    private var environmentsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Meus ambientes").font(.title2.weight(.bold))
                Spacer()
                if let roots = model.roots, !roots.isEmpty {
                    NavigationLink("Ver todos", value: InventoryRoute.environments)
                        .font(.subheadline.weight(.semibold))
                }
            }
            if let roots = model.roots {
                if roots.isEmpty {
                    CubbiEmptyState(
                        title: CubbiLocalization.text("Nenhum ambiente ainda"),
                        message: CubbiLocalization.text("Crie um ambiente para organizar suas coisas."),
                        systemImage: "shippingbox",
                        actionTitle: CubbiLocalization.text("Criar ambiente"),
                        action: { showEnvironmentEditor = true }
                    )
                } else {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 130), spacing: 12)], spacing: 12) {
                        ForEach(Array(roots.prefix(4)), id: \.id) { item in
                            NavigationLink(value: InventoryRoute.node(item.id)) {
                                EnvironmentTile(item: item)
                            }
                            .buttonStyle(.plain)
                            .accessibilityIdentifier("inventory.root.\(item.id)")
                            .contextMenu { menu(for: item.node) }
                        }
                    }
                }
            } else if let error = model.rootsError {
                CubbiErrorState(message: error, retry: { Task { await model.loadRoots() } })
            } else {
                CubbiLoadingState(title: CubbiLocalization.text("Carregando ambientes…"))
            }
            if model.roots != nil, let error = model.rootsError {
                CubbiOfflineBanner(message: error)
            }
        }
        .foregroundStyle(CubbiColors.foreground)
    }

    private var recentSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Itens recentes").font(.title2.weight(.bold))
                Spacer()
                if let recent = model.recent, !recent.isEmpty {
                    NavigationLink("Ver todos", value: InventoryRoute.allItems)
                        .font(.subheadline.weight(.semibold))
                }
            }
            if let recent = model.recent {
                if recent.isEmpty {
                    CubbiCard {
                        Text("Você ainda não guardou nenhum item.")
                            .font(.subheadline)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                } else {
                    CubbiCard {
                        VStack(spacing: 10) {
                            ForEach(Array(recent.prefix(5)), id: \.id) { item in
                                NavigationLink(value: InventoryRoute.node(item.id)) {
                                    InventoryNodeRow(item: item)
                                }
                                .buttonStyle(.plain)
                                .contextMenu { menu(for: item.node) }
                                if item.id != recent.prefix(5).last?.id { Divider() }
                            }
                        }
                    }
                }
            } else if let error = model.recentError {
                CubbiErrorState(message: error, retry: { Task { await model.loadRecent() } })
            } else {
                CubbiLoadingState(title: CubbiLocalization.text("Carregando itens…"))
            }
            if model.recent != nil, let error = model.recentError {
                CubbiOfflineBanner(message: error)
            }
        }
        .foregroundStyle(CubbiColors.foreground)
    }

    @ViewBuilder private func menu(for node: Node) -> some View {
        Button { editingNode = node } label: { Label("Editar", systemImage: "pencil") }
        Button(role: .destructive) { deletingNode = node } label: { Label("Excluir", systemImage: "trash") }
    }

    private func refreshAfterEdit() {
        Task { await reload() }
    }

    private func reload() async {
        extrasRevision &+= 1
        await model.load()
        await session.refreshSummary()
    }

    private func delete(_ node: Node) async {
        deletingNode = nil
        do {
            try await repository.delete(id: node.id)
            CubbiHaptics.success()
            await reload()
        } catch {
            alertMessage = CubbiLocalization.text("Não foi possível excluir o item.")
        }
    }
}

@MainActor
private final class InventoryHomeModel: ObservableObject {
    @Published private(set) var roots: [NodeListItem]?
    @Published private(set) var recent: [NodeListItem]?
    @Published private(set) var rootsError: String?
    @Published private(set) var recentError: String?
    private let repository: NodeRepository
    private var rootRequest = UUID()
    private var recentRequest = UUID()

    init(repository: NodeRepository) {
        self.repository = repository
    }

    func load() async {
        async let roots: Void = loadRoots()
        async let recent: Void = loadRecent()
        _ = await (roots, recent)
    }

    func loadRoots() async {
        let request = UUID()
        rootRequest = request
        rootsError = nil
        do {
            let local = try await repository.localRoots()
            let status = try await repository.scopeStatus(parentId: nil)
            guard rootRequest == request, !Task.isCancelled else { return }
            if !local.isEmpty || status != nil {
                roots = local
                CubbiPerformance.mark(.homeLocalDataReady)
                CubbiLaunchPerformance.finish(.completed)
            } else {
                roots = nil
                CubbiLaunchPerformance.finish(.cacheMiss)
            }
        } catch {
            guard rootRequest == request, !Task.isCancelled else { return }
            CubbiLaunchPerformance.finish(.failed)
        }
        do {
            let refreshed = try await repository.refreshRoots()
            guard rootRequest == request, !Task.isCancelled else { return }
            roots = refreshed
        } catch {
            guard rootRequest == request, !Task.isCancelled else { return }
            if isAccessFailure(error) { revokeDisplay(); return }
            roots = try? await repository.localRoots()
            rootsError = CubbiLocalization.text("Não foi possível atualizar os ambientes.")
        }
    }

    func loadRecent() async {
        let request = UUID()
        recentRequest = request
        recentError = nil
        do {
            let local = try await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            guard recentRequest == request, !Task.isCancelled else { return }
            recent = local
        } catch {
            guard recentRequest == request, !Task.isCancelled else { return }
        }
        do {
            let refreshed = try await repository.refreshRecent(limit: 100).filter { $0.parentId != nil }
            guard recentRequest == request, !Task.isCancelled else { return }
            recent = refreshed
        } catch {
            guard recentRequest == request, !Task.isCancelled else { return }
            if isAccessFailure(error) { revokeDisplay(); return }
            recent = try? await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            recentError = CubbiLocalization.text("Não foi possível atualizar os itens recentes.")
        }
    }

    private func isAccessFailure(_ error: Error) -> Bool {
        if let api = error as? APIError, [401, 403, 404].contains(api.statusCode) { return true }
        if let repository = error as? NodeRepositoryError, [.closed, .accountChanged, .accessDenied].contains(repository) { return true }
        return false
    }

    private func revokeDisplay() {
        rootRequest = UUID()
        recentRequest = UUID()
        roots = nil
        recent = nil
        rootsError = CubbiLocalization.text("Seu inventário não está disponível.")
        recentError = rootsError
    }
}

struct EnvironmentTile: View {
    let item: NodeListItem

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Cubbi3DIcon(name: item.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 56)
                .accessibilityHidden(true)
            Text(item.title)
                .font(.headline)
                .foregroundStyle(CubbiColors.foreground)
            Text("\(item.childrenCount) itens")
                .font(.footnote)
                .foregroundStyle(CubbiColors.secondaryForeground)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(CubbiColors.accent, in: RoundedRectangle(cornerRadius: 16))
    }
}

struct InventoryNodeRow: View {
    let item: NodeListItem

    var body: some View {
        HStack(spacing: 12) {
            if let url = item.thumbnailUrl.flatMap(URL.init(string:)) {
                CubbiRemoteImage(url: url, maxPixelSize: 160)
                    .frame(width: 44, height: 44)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .accessibilityHidden(true)
            } else {
                Cubbi3DIcon(name: item.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 44)
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(item.title)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(CubbiColors.foreground)
                let subtitle = item.ancestors.map(\.title).joined(separator: " · ")
                if !subtitle.isEmpty {
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                        .lineLimit(2)
                } else if let description = item.description, !description.isEmpty {
                    Text(description)
                        .font(.caption)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                        .lineLimit(2)
                }
            }
            Spacer(minLength: 8)
            Image(systemName: "chevron.right")
                .font(.caption.weight(.semibold))
                .foregroundStyle(CubbiColors.secondaryForeground)
                .accessibilityHidden(true)
        }
        .contentShape(Rectangle())
        .frame(minHeight: 48)
    }
}


