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
    let onOpenSettings: (() -> Void)?
    let showsToolbarAdd: Bool
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var extrasRevision = 0
    @State private var extrasSuspended = false
    @StateObject private var model: InventoryHomeModel
    @State private var path: [InventoryRoute] = []
    @State private var showEnvironmentEditor = false
    @State private var createdEnvironmentID: String?
    @State private var showItemEditor = false
    @State private var editingNode: Node?
    @State private var deletingNode: Node?
    @State private var alertMessage: String?

    init(repository: NodeRepository, refreshRevision: Int = 0,
         externalNodeID: String? = nil, onExternalNodeOpened: @escaping (String) -> Void = { _ in },
         onOpenSettings: (() -> Void)? = nil, showsToolbarAdd: Bool = true) {
        self.repository = repository
        self.refreshRevision = refreshRevision
        self.externalNodeID = externalNodeID
        self.onExternalNodeOpened = onExternalNodeOpened
        self.onOpenSettings = onOpenSettings
        self.showsToolbarAdd = showsToolbarAdd
        _model = StateObject(wrappedValue: InventoryHomeModel(repository: repository))
    }

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                if model.roots?.isEmpty == true, model.rootsError == nil {
                    firstEnvironment
                        .padding(.horizontal, CubbiSpacing.screen)
                        .padding(.top, 36)
                } else {
                    VStack(alignment: .leading, spacing: 24) {
                        searchLink
                        assistantLink
                        environmentsSection
                        if !extrasSuspended && !session.revocationInProgress {
                            InventoryInsightsSummaryView(service: session.extras, onOpen: { path.append(.insights) })
                                .id("insights-\(extrasRevision)")
                            if model.recent?.isEmpty == false {
                                UpcomingRemindersView(service: session.extras, onOpenNode: { path.append(.node($0)) })
                                    .id("reminders-\(extrasRevision)")
                            }
                        }
                        recentSection
                    }
                    .padding(.horizontal, CubbiSpacing.screen)
                    .padding(.top, 12)
                    .padding(.bottom, 24)
                }
            }
            .background(CubbiColors.background)
            .navigationTitle("")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    CubbiBrandHeader()
                }
                ToolbarItemGroup(placement: .navigationBarTrailing) {
                    if let onOpenSettings {
                        Button {
                            CubbiHaptics.selection()
                            onOpenSettings()
                        } label: { Image(systemName: "gearshape") }
                        .accessibilityLabel("Configurações")
                        .accessibilityIdentifier("inventory.settings")
                    }
                    if showsToolbarAdd {
                        Button {
                            CubbiHaptics.selection()
                            showItemEditor = true
                        } label: { Image(systemName: "plus") }
                        .accessibilityLabel("Adicionar item")
                        .accessibilityIdentifier("inventory.addItem")
                    }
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
            .task { await model.load(); session.requestInventorySync() }
            .task(id: externalNodeID) {
                guard let externalNodeID else { return }
                if path.last != .node(externalNodeID) { path.append(.node(externalNodeID)) }
                onExternalNodeOpened(externalNodeID)
            }
            .onChange(of: path) { value in
                if value.isEmpty { Task { await reload() } }
            }
            .onChange(of: refreshRevision) { _ in Task { await reload() } }
            .onChange(of: session.revocationEpoch) { _ in
                editingNode = nil
                deletingNode = nil
                createdEnvironmentID = nil
                showEnvironmentEditor = false
                showItemEditor = false
                extrasSuspended = true
                model.invalidateVisibleData()
                guard !session.revocationInProgress else { return }
                Task { await model.reloadLocalAfterRevocation() }
            }
            .sheet(isPresented: $showEnvironmentEditor, onDismiss: {
                let created = createdEnvironmentID
                createdEnvironmentID = nil
                if let created, !session.revocationInProgress { path.append(.node(created)) }
                refreshAfterEdit()
            }) {
                NodeEditorView(repository: repository, kind: .environment, onEnvironmentCreated: { createdEnvironmentID = $0.id })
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
                Image(systemName: "magnifyingglass")
                    .font(.title3.weight(.medium))
                    .accessibilityHidden(true)
                Text("Buscar um item...")
                    .font(CubbiTypography.body)
                Spacer(minLength: 0)
            }
            .foregroundStyle(CubbiColors.secondaryForeground)
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .frame(minHeight: 52)
            .background(CubbiColors.secondary, in: RoundedRectangle(cornerRadius: 16))
            .contentShape(Rectangle())
        }
        .buttonStyle(CubbiCardPressStyle())
        .accessibilityLabel("Buscar um item")
        .accessibilityIdentifier("inventory.search")
    }

    private var assistantLink: some View {
        NavigationLink(value: InventoryRoute.assistant) {
            CubbiCard(style: .accent, padding: 14) {
                HStack(alignment: .center, spacing: 12) {
                    CubbiAssetImage(name: "bibi-oi", fallbackSystemImage: "sparkles")
                        .frame(width: 52, height: 52)
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Pergunte à Bibi").font(CubbiTypography.subheading)
                            .foregroundStyle(CubbiColors.foreground)
                        Text("Ela lembra onde você guardou cada coisa.")
                            .font(CubbiTypography.caption)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(CubbiColors.brand)
                        .accessibilityHidden(true)
                }
            }
        }
        .buttonStyle(CubbiCardPressStyle())
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("inventory.assistant")
    }

    private var firstEnvironment: some View {
        CubbiEmptyState(
            title: CubbiLocalization.text("Sua casa começa aqui"),
            message: CubbiLocalization.text("Comece criando um ambiente, como Quarto ou Cozinha, e guarde seus itens nele."),
            systemImage: "shippingbox",
            icon3D: "caixa-aberta",
            actionTitle: CubbiLocalization.text("Criar primeiro ambiente"),
            action: { showEnvironmentEditor = true }
        )
        .accessibilityIdentifier("inventory.firstEnvironment")
    }

    private func sectionHeader(_ title: LocalizedStringKey, destination: InventoryRoute?) -> some View {
        let heading = Text(title)
            .font(CubbiTypography.heading)
            .accessibilityAddTraits(.isHeader)
        return Group {
            if dynamicTypeSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: 4) {
                    heading
                    if let destination {
                        NavigationLink("Ver todos", value: destination)
                            .font(CubbiTypography.subheadlineStrong)
                            .frame(minHeight: CubbiSpacing.minimumTarget, alignment: .leading)
                    }
                }
            } else {
                HStack {
                    heading
                    Spacer(minLength: 8)
                    if let destination {
                        NavigationLink("Ver todos", value: destination)
                            .font(CubbiTypography.subheadlineStrong)
                            .frame(minHeight: CubbiSpacing.minimumTarget, alignment: .trailing)
                    }
                }
            }
        }
    }

    private var environmentsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            sectionHeader("Meus ambientes", destination: model.roots?.isEmpty == false ? .environments : nil)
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
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12),
                                                   count: dynamicTypeSize.isAccessibilitySize ? 1 : 2), spacing: 12) {
                        ForEach(Array(roots.prefix(4)), id: \.id) { item in
                            NavigationLink(value: InventoryRoute.node(item.id)) {
                                EnvironmentTile(item: item)
                            }
                            .buttonStyle(CubbiCardPressStyle())
                            .accessibilityIdentifier("inventory.root.\(item.id)")
                            .contextMenu {
                                menu(for: item.node)
                            } preview: {
                                HomeNodePreview(item: item)
                            }
                        }
                    }
                }
            } else if let error = model.rootsError {
                CubbiErrorState(message: error, retry: { Task { await model.loadRoots() } })
            } else {
                CubbiHomeSkeleton(kind: .environments)
            }
            if model.roots != nil, let error = model.rootsError {
                CubbiOfflineBanner(message: error)
            }
        }
        .foregroundStyle(CubbiColors.foreground)
    }

    private var recentSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            sectionHeader("Itens recentes", destination: model.recent?.isEmpty == false ? .allItems : nil)
            if let recent = model.recent {
                if recent.isEmpty {
                    CubbiCard(style: .outlined, padding: 16) {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Nenhum item guardado ainda").font(CubbiTypography.subheading)
                            Text("Toque em “Adicionar” para fotografar seu primeiro item.")
                                .font(CubbiTypography.subheadline)
                                .foregroundStyle(CubbiColors.secondaryForeground)
                            Button {
                                CubbiHaptics.selection()
                                showItemEditor = true
                            } label: {
                                Label("Adicionar item", systemImage: "plus")
                                    .font(CubbiTypography.subheadlineStrong)
                                    .frame(minHeight: CubbiSpacing.minimumTarget)
                            }
                        }
                    }
                } else {
                    CubbiCard(style: .elevated, padding: 14) {
                        VStack(spacing: 0) {
                            ForEach(Array(recent.prefix(5)), id: \.id) { item in
                                NavigationLink(value: InventoryRoute.node(item.id)) {
                                    InventoryNodeRow(item: item, showDate: true)
                                }
                                .buttonStyle(CubbiCardPressStyle())
                                .contextMenu {
                                    menu(for: item.node)
                                } preview: {
                                    HomeNodePreview(item: item)
                                }
                                if item.id != recent.prefix(5).last?.id { Divider() }
                            }
                        }
                    }
                }
            } else if let error = model.recentError {
                CubbiErrorState(message: error, retry: { Task { await model.loadRecent() } })
            } else {
                CubbiHomeSkeleton(kind: .items)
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
        guard !session.revocationInProgress else { return }
        extrasSuspended = false
        extrasRevision &+= 1
        await model.load()
        session.requestInventorySync()
        session.scheduleSummaryRefresh()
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
            let fallback = try? await repository.localRoots()
            guard rootRequest == request, !Task.isCancelled else { return }
            roots = fallback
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
            let fallback = try? await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            guard recentRequest == request, !Task.isCancelled else { return }
            recent = fallback
            recentError = CubbiLocalization.text("Não foi possível atualizar os itens recentes.")
        }
    }

    private func isAccessFailure(_ error: Error) -> Bool {
        if let api = error as? APIError, [401, 403, 404].contains(api.statusCode) { return true }
        if let repository = error as? NodeRepositoryError, [.closed, .accountChanged, .accessDenied].contains(repository) { return true }
        return false
    }

    func invalidateVisibleData() {
        revokeDisplay()
    }

    func reloadLocalAfterRevocation() async {
        let rootTicket = UUID()
        let recentTicket = UUID()
        rootRequest = rootTicket
        recentRequest = recentTicket
        async let authorizedRoots = try? repository.localRoots()
        async let authorizedRecent = try? repository.localRecent(limit: 100)
        let (rootRows, recentRows) = await (authorizedRoots, authorizedRecent)
        guard !Task.isCancelled, rootRequest == rootTicket, recentRequest == recentTicket else { return }
        roots = rootRows
        recent = recentRows?.filter { $0.parentId != nil }
        if rootRows != nil { rootsError = nil }
        if recentRows != nil { recentError = nil }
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
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private var iconName: String {
        item.metadata["icon"]?.stringValue ?? "caixa-aberta"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .center) {
                Cubbi3DIcon(name: iconName, size: 56)
                Spacer(minLength: 4)
                Image(systemName: "chevron.right")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(CubbiColors.brand)
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 3) {
                Text(item.title)
                    .font(CubbiTypography.subheading)
                    .foregroundStyle(CubbiColors.foreground)
                    .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 2)
                Text(itemCount)
                    .font(CubbiTypography.caption)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(CubbiEnvironmentIcon.tint(for: iconName), in: RoundedRectangle(cornerRadius: 18))
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
    }

    private var itemCount: String {
        switch item.childrenCount {
        case 0: CubbiLocalization.text("Nenhum item")
        case 1: CubbiLocalization.text("1 item")
        default: CubbiLocalization.text("\(item.childrenCount) itens")
        }
    }
}

struct InventoryNodeRow: View {
    let item: NodeListItem
    var showDate = false
    var showsDisclosure = true
    @Environment(\.locale) private var locale
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private var subtitle: String {
        let ancestors = item.ancestors.map(\.title).joined(separator: " · ")
        return ancestors.isEmpty ? item.description ?? "" : ancestors
    }

    var body: some View {
        HStack(alignment: .center, spacing: 12) {
            if let url = item.thumbnailUrl.flatMap({ URL(string: $0) }) {
                CubbiPrivateInventoryImage(
                    reference: .thumbnail(nodeID: item.id, url: url, nodeRevision: item.updatedAt),
                    maxPixelSize: 160
                )
                    .frame(width: 40, height: 40)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .accessibilityHidden(true)
            } else {
                Cubbi3DIcon(name: item.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 40)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(item.title)
                    .font(CubbiTypography.subheadlineStrong)
                    .foregroundStyle(CubbiColors.foreground)
                if !subtitle.isEmpty {
                    Text(subtitle)
                        .font(CubbiTypography.caption)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                        .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 2)
                }
                if showDate && dynamicTypeSize.isAccessibilitySize, let date = dateSubtitle {
                    Text(date)
                        .font(CubbiTypography.caption)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
            }
            Spacer(minLength: 4)
            if showDate && !dynamicTypeSize.isAccessibilitySize, let date = dateSubtitle {
                Text(date)
                    .font(CubbiTypography.caption)
                    .foregroundStyle(CubbiColors.secondaryForeground)
                    .lineLimit(1)
                    .layoutPriority(-1)
            }
            if showsDisclosure {
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(CubbiColors.secondaryForeground)
                    .accessibilityHidden(true)
            }
        }
        .padding(.vertical, 6)
        .frame(minHeight: 58)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
    }

    private var dateSubtitle: String? {
        guard let date = InventoryCalendar.instant(item.updatedAt) else { return nil }
        let calendar = InventoryCalendar.gregorian()
        let days = max(0, calendar.dateComponents([.day], from: calendar.startOfDay(for: date),
                                                 to: calendar.startOfDay(for: .now)).day ?? 0)
        if days < 7 {
            let formatter = RelativeDateTimeFormatter()
            formatter.locale = locale
            formatter.dateTimeStyle = .named
            formatter.unitsStyle = .abbreviated
            return formatter.localizedString(from: DateComponents(day: -days))
        }
        return date.formatted(.dateTime.day().month(.abbreviated).locale(locale))
    }
}

private struct HomeNodePreview: View {
    let item: NodeListItem

    var body: some View {
        VStack(spacing: 12) {
            Cubbi3DIcon(name: item.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 92)
            Text(item.title).font(CubbiTypography.heading)
                .foregroundStyle(CubbiColors.foreground)
            if !item.ancestors.isEmpty {
                Text(item.ancestors.map(\.title).joined(separator: " · "))
                    .font(CubbiTypography.caption)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            } else if let note = item.description, !note.isEmpty {
                Text(note).font(CubbiTypography.caption)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            }
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: 260)
        .padding(24)
        .background(CubbiColors.card)
        .accessibilityElement(children: .combine)
    }
}
