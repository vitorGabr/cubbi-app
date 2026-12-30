import CubbiCore
import SwiftUI

struct NodeDetailView: View {
    let id: String
    let repository: NodeRepository
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var visibleEpoch: UInt64?
    @State private var revocationReload: Task<Void, Never>?
    @State private var suppressDismissRefresh = false
    @State private var selectedChildForEdit: Node?
    @State private var selectedChildForDelete: Node?
    @State private var selectedChildToOpen: String?
    @State private var showingChild = false
    @State private var showReminder = false
    @State private var showPhotos = false
    @State private var showCatalog = false
    @State private var showLend = false
    @State private var showShareLocation = false
    @State private var extrasRevision = 0
    @StateObject private var model: NodeDetailModel
    @State private var showEdit = false
    @State private var showMove = false
    @State private var showCreate = false
    @State private var confirmDelete = false
    @State private var pending = false
    @State private var mutationError: String?
    @State private var selection = 0

    init(id: String, repository: NodeRepository) {
        self.id = id
        self.repository = repository
        _model = StateObject(wrappedValue: NodeDetailModel(id: id, repository: repository))
    }

    var body: some View {
        mediaPresentations
        .confirmationDialog("Excluir?", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("Excluir", role: .destructive) { Task { await delete() } }
            Button("Cancelar", role: .cancel) {}
        } message: {
            Text("Esta ação exclui o item ou ambiente. Os objetos guardados nele também podem ser afetados.")
        }
        .alert("Não foi possível concluir", isPresented: Binding(
            get: { mutationError != nil }, set: { if !$0 { mutationError = nil } }
        )) {
            Button("OK", role: .cancel) {}
        } message: { Text(mutationError ?? "") }
    }

    private var detailContent: some View {
        Group {
            if visibleEpoch == session.revocationEpoch, !session.revocationInProgress, let details = model.details {
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        if let error = model.detailsError {
                            CubbiOfflineBanner(message: error)
                        }
                        if details.node.parentId != nil {
                            photoHero(details)
                        }
                        header(details)
                        childrenSection
                        if details.node.parentId != nil {
                            NodePropertiesView(service: session.extras, nodeID: id, initial: details.properties, onChanged: refreshDetails)
                                .id("properties-\(extrasRevision)")
                            NodeRemindersView(service: session.extras, nodeID: id, nodeTitle: details.node.title,
                                              initial: details.reminders, onChanged: refreshDetails)
                                .id("reminders-\(extrasRevision)")
                            InventoryLoanStatusView(node: details.node, onLend: { showLend = true }, onChanged: refreshDetails)
                                .id("loan-\(extrasRevision)")
                        }
                        historySection(details)
                    }
                    .padding(20)
                }
                .refreshable { await reload() }
                .safeAreaInset(edge: .bottom) {
                    if details.node.parentId != nil {
                        HStack {
                            CubbiPrimaryButton(title: CubbiLocalization.text("Mover"), systemImage: "mappin.and.ellipse", isLoading: pending) {
                                showMove = true
                            }
                            Button { showEdit = true } label: {
                                Image(systemName: "pencil").font(.headline)
                                    .frame(width: 56, height: 56)
                            }
                            .buttonStyle(.bordered)
                            .accessibilityLabel("Editar")
                            .disabled(pending)
                        }
                        .padding(.horizontal, 20)
                        .padding(.vertical, 8)
                        .background(.regularMaterial)
                    }
                }
            } else if visibleEpoch == session.revocationEpoch, !session.revocationInProgress, let error = model.detailsError {
                CubbiErrorState(message: error, retry: { Task { await model.load() } })
            } else {
                CubbiLoadingState(title: CubbiLocalization.text("Abrindo…"))
            }
        }
    }

    private var navigationContent: some View {
        detailContent
        .background(CubbiColors.background)
        .navigationTitle(visibleEpoch == session.revocationEpoch && !session.revocationInProgress ? model.details?.node.title ?? "" : "")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                if visibleEpoch == session.revocationEpoch, !session.revocationInProgress, model.details != nil {
                    Menu {
                        Button { Task { await reload() } } label: {
                            Label("Atualizar", systemImage: "arrow.clockwise")
                        }
                        .accessibilityIdentifier("inventory.detail.refresh")
                        Button { showEdit = true } label: { Label("Editar", systemImage: "pencil") }
                        Button { showCreate = true } label: { Label("Adicionar item", systemImage: "plus") }
                        Button { showCatalog = true } label: { Label("Catalogar por foto", systemImage: "camera") }
                        if model.details?.node.parentId != nil {
                            Button { showMove = true } label: { Label("Mover", systemImage: "mappin") }
                            Button { showReminder = true } label: { Label("Criar lembrete", systemImage: "bell") }
                            Button { showPhotos = true } label: { Label("Gerenciar fotos", systemImage: "photo.on.rectangle") }
                            Button { showLend = true } label: { Label("Emprestar", systemImage: "person.crop.circle.badge.checkmark") }
                            Button { showShareLocation = true } label: { Label("Compartilhar local", systemImage: "paperplane") }
                        }
                        Button(role: .destructive) { confirmDelete = true } label: { Label("Excluir", systemImage: "trash") }
                    } label: {
                        Image(systemName: "ellipsis.circle")
                    }
                    .disabled(pending)
                    .accessibilityLabel("Ações")
                }
            }
        }
        .task {
            if visibleEpoch != session.revocationEpoch { model.invalidateSnapshot() }
            visibleEpoch = session.revocationEpoch
            if !session.revocationInProgress { await model.load() }
        }
        .onChange(of: session.revocationEpoch) { epoch in handleRevocation(epoch) }
        .onDisappear {
            revocationReload?.cancel()
            model.cancelLoads()
        }
        .onChange(of: model.details?.images.count) { count in
            selection = min(selection, max(0, (count ?? 0) - 1))
        }
        .navigationDestination(isPresented: $showingChild) {
            if let childID = selectedChildToOpen { NodeDetailView(id: childID, repository: repository) }
        }
    }

    private var editPresentations: some View {
        navigationContent
        .sheet(item: $selectedChildForEdit, onDismiss: refresh) { child in
            NodeEditorView(repository: repository, kind: .item, existing: child)
        }
        .sheet(isPresented: $showReminder, onDismiss: refresh) {
            if let node = model.details?.node, visibleEpoch == session.revocationEpoch {
                ReminderEditorView(service: session.extras, nodeID: node.id, nodeTitle: node.title,
                                   onDenied: { model.invalidateSnapshot() },
                                   onSaved: { _ in refreshDetails() })
            }
        }
        .confirmationDialog("Excluir?", isPresented: Binding(
            get: { selectedChildForDelete != nil }, set: { if !$0 { selectedChildForDelete = nil } }
        ), titleVisibility: .visible, presenting: selectedChildForDelete) { child in
            Button("Excluir", role: .destructive) { Task { await deleteChild(child.id) } }
            Button("Cancelar", role: .cancel) {}
        } message: { child in
            Text("Isso exclui \(child.title). Os objetos guardados nele também podem ser afetados.")
        }
        .sheet(isPresented: $showEdit, onDismiss: refresh) {
            if !session.revocationInProgress, visibleEpoch == session.revocationEpoch, let node = model.details?.node {
                NodeEditorView(repository: repository, kind: node.parentId == nil ? .environment : .item, existing: node)
            }
        }
        .fullScreenCover(isPresented: $showCreate, onDismiss: refresh) {
            NodeEditorView(repository: repository, kind: .item, initialParentID: id, initialParentTitle: model.details?.node.title)
        }
        .sheet(isPresented: $showMove) {
            NodeLocationPickerView(
                repository: repository,
                excludedID: id,
                currentID: model.details?.node.parentId
            ) { parent in
                showMove = false
                Task { await move(to: parent.id) }
            }
        }
    }

    private var mediaPresentations: some View {
        editPresentations
        .fullScreenCover(isPresented: $showPhotos, onDismiss: refresh) {
            if !session.revocationInProgress, visibleEpoch == session.revocationEpoch, let details = model.details {
                InventoryMediaPaywallHost(reason: .photos) { paywall in
                    NodePhotoManagerView(nodeID: id, title: details.node.title, media: session.media,
                                         imagesPerNode: session.planAccess.imagesPerNode, isPremium: session.planAccess.isPremium,
                                         onChanged: { Task { try? await repository.invalidateInventoryExtras(nodeID: id); await session.refreshPlan() } },
                                         onPaywall: { paywall.wrappedValue = true })
                }
            }
        }
        .fullScreenCover(isPresented: $showCatalog, onDismiss: refresh) {
            if !session.revocationInProgress, visibleEpoch == session.revocationEpoch, let details = model.details {
                InventoryMediaPaywallHost(reason: .items) { paywall in
                    PhotoCatalogView(placeID: id, placeTitle: details.node.title, placeParentID: details.node.parentId,
                                     media: session.media, remainingNodeSlots: session.planAccess.isPremium ? nil : session.remainingNodes,
                                     onChanged: { Task { try? await repository.invalidateInventoryExtras(nodeID: id); await session.refreshPlan() } },
                                     onPaywall: { paywall.wrappedValue = true })
                }
            }
        }
        .sheet(isPresented: $showLend, onDismiss: {
            if suppressDismissRefresh { suppressDismissRefresh = false; return }
            guard visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
            Task { try? await repository.invalidateInventoryExtras(nodeID: id); await reload() }
        }) {
            if !session.revocationInProgress, visibleEpoch == session.revocationEpoch, let node = model.details?.node {
                NavigationStack {
                    LendItemView(api: session.api, generation: session.generation, node: node)
                }
            }
        }
        .sheet(isPresented: $showShareLocation, onDismiss: refresh) {
            if !session.revocationInProgress, visibleEpoch == session.revocationEpoch, let details = model.details {
                ShareLocationView(api: session.api, generation: session.generation, details: details)
            }
        }
    }

    private func handleRevocation(_ epoch: UInt64) {
        revocationReload?.cancel()
        model.invalidateSnapshot()
        visibleEpoch = epoch
        extrasRevision &+= 1
        let editingPresented = showEdit || showCreate || showPhotos
        let sharingPresented = showCatalog || showLend || showShareLocation
        let childEditingPresented = selectedChildForEdit != nil || showReminder
        suppressDismissRefresh = editingPresented || sharingPresented || childEditingPresented
        showEdit = false
        showCreate = false
        showMove = false
        showPhotos = false
        showCatalog = false
        showLend = false
        showShareLocation = false
        showReminder = false
        selectedChildForEdit = nil
        selectedChildForDelete = nil
        selectedChildToOpen = nil
        showingChild = false
        confirmDelete = false
        mutationError = nil
        if !session.revocationInProgress { revocationReload = Task { await model.loadAuthorizedLocal() } }
    }

    private func photoHero(_ details: NodeDetails) -> some View {
        VStack(spacing: 12) {
            if details.images.isEmpty {
                Cubbi3DIcon(name: details.node.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 112)
                    .frame(maxWidth: .infinity)
                    .frame(height: 170)
            } else {
                TabView(selection: $selection) {
                    ForEach(Array(details.images.sorted(by: { $0.position < $1.position }).enumerated()), id: \.element.id) { index, image in
                        Group {
                            if abs(index - selection) <= 1, let url = URL(string: image.url) {
                                CubbiPrivateInventoryImage(
                                    reference: .photo(
                                        nodeID: details.node.id, imageID: image.id, url: url,
                                        expiresAt: image.urlExpiresAt, createdAt: image.createdAt
                                    ),
                                    contentMode: .fit, maxPixelSize: 1000
                                )
                            } else {
                                CubbiDecodedImageSurface(image: nil, contentMode: .fit)
                            }
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .tag(index)
                    }
                }
                .tabViewStyle(.page(indexDisplayMode: details.images.count > 1 ? .automatic : .never))
                .frame(height: 260)
                .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 16))
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .accessibilityLabel("Fotos do item")
            }
            Button {
                showPhotos = true
            } label: {
                Label("Gerenciar fotos", systemImage: "photo.on.rectangle")
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity, minHeight: 44)
            }
            .buttonStyle(.bordered)
        }
    }

    private func header(_ details: NodeDetails) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            if details.node.parentId == nil {
                Cubbi3DIcon(name: details.node.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 64)
            }
            Text(details.node.title)
                .font(.largeTitle.weight(.heavy))
                .foregroundStyle(CubbiColors.foreground)
                .accessibilityAddTraits(.isHeader)
            if let parent = details.path.last(where: { $0.id == details.node.parentId }) {
                NavigationLink(value: InventoryRoute.node(parent.id)) {
                    CubbiCard {
                        HStack {
                            Cubbi3DIcon(name: "localizacao", size: 42)
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Guardado em").font(.caption)
                                Text(details.path.filter { $0.id != details.node.id }.map(\.title).joined(separator: " · "))
                                    .font(.headline)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.caption)
                        }
                        .foregroundStyle(CubbiColors.primary)
                    }
                }
                .buttonStyle(.plain)
            }
            if details.node.parentId == nil {
                if details.node.childrenCount == 0 {
                    Text("Nenhum item").font(CubbiTypography.caption).foregroundStyle(CubbiColors.secondaryForeground)
                } else if details.node.childrenCount == 1 {
                    Text("1 item").font(CubbiTypography.caption).foregroundStyle(CubbiColors.secondaryForeground)
                } else {
                    Text("\(details.node.childrenCount) itens").font(CubbiTypography.caption).foregroundStyle(CubbiColors.secondaryForeground)
                }
            }
            if let note = details.node.description, !note.isEmpty {
                if note.count <= 48 {
                    Text(note).font(CubbiTypography.body).foregroundStyle(CubbiColors.secondaryForeground)
                } else {
                    CubbiCard {
                        HStack(alignment: .top) {
                            Cubbi3DIcon(name: "bloco-de-notas", size: 28)
                            Text(note).font(CubbiTypography.body)
                        }
                    }
                }
            }
        }
    }

    private var childrenSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Itens guardados").font(.title2.weight(.bold))
                Spacer()
                Button("Adicionar") { showCreate = true }
                    .font(.subheadline.weight(.semibold))
            }
            if !session.revocationInProgress, visibleEpoch == session.revocationEpoch, let details = model.details {
                HStack(spacing: 12) {
                    NavigationLink(value: InventoryRoute.search(details.node.id)) {
                        Label("Buscar aqui", systemImage: "magnifyingglass")
                    }.buttonStyle(.bordered)
                    Button {
                        showCatalog = true
                    } label: {
                        Label("Por foto", systemImage: "camera")
                    }.buttonStyle(.bordered)
                }
                .font(.subheadline.weight(.medium))
            }
            if let children = model.children {
                if children.isEmpty {
                    Text("Nenhum item guardado aqui.")
                        .font(.subheadline)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                } else {
                    LazyVStack(spacing: 8) {
                        ForEach(children, id: \.id) { child in
                            NavigationLink(value: InventoryRoute.node(child.id)) {
                                InventoryNodeRow(item: child)
                            }
                            .buttonStyle(.plain)
                            .contextMenu {
                                Button {
                                    selectedChildToOpen = child.id
                                    showingChild = true
                                } label: { Label("Abrir", systemImage: "arrow.up.right.square") }
                                Button { selectedChildForEdit = child.node } label: { Label("Editar", systemImage: "pencil") }
                                Button(role: .destructive) { selectedChildForDelete = child.node } label: { Label("Excluir", systemImage: "trash") }
                            }
                            Divider()
                        }
                    }
                }
            } else if let error = model.childrenError {
                CubbiErrorState(message: error, retry: { Task { await model.loadChildren() } })
            } else {
                CubbiLoadingState(title: CubbiLocalization.text("Carregando itens…"))
            }
            if model.children != nil, let error = model.childrenError {
                CubbiOfflineBanner(message: error)
            }
        }
    }

    private func historySection(_ details: NodeDetails) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Histórico").font(.title2.weight(.bold))
            CubbiCard {
                VStack(alignment: .leading, spacing: 12) {
                    ForEach(details.history, id: \.id) { move in
                        VStack(alignment: .leading, spacing: 3) {
                            Text("Movido para \(move.toParent?.title ?? CubbiLocalization.text("fora do ambiente"))")
                                .font(.body)
                            Text(InventoryDates.display(move.movedAt))
                                .font(.caption)
                                .foregroundStyle(CubbiColors.secondaryForeground)
                        }
                        Divider()
                    }
                    let origin = details.history.isEmpty ? details.path.last(where: { $0.id == details.node.parentId })?.title : details.history.last?.fromParent?.title
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Criado em \(origin ?? CubbiLocalization.text("fora do ambiente"))")
                        Text(InventoryDates.display(details.node.createdAt))
                            .font(.caption)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                }
            }
        }
    }

    private func refresh() {
        if suppressDismissRefresh { suppressDismissRefresh = false; return }
        guard visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        Task { await reload() }
    }

    private func deleteChild(_ childID: String) async {
        guard !pending, visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        pending = true
        let epoch = session.revocationEpoch
        defer { pending = false }
        do {
            try await repository.delete(id: childID)
            guard !Task.isCancelled, epoch == session.revocationEpoch else { return }
            CubbiHaptics.success()
            await reload()
        } catch {
            guard !Task.isCancelled, epoch == session.revocationEpoch else { return }
            if ExtrasAccessFailure.isDenied(error) {
                model.invalidateSnapshot()
                await model.loadAuthorizedLocal()
            }
            mutationError = CubbiLocalization.text("Não foi possível excluir.")
        }
    }

    private func refreshDetails() {
        guard visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        let epoch = session.revocationEpoch
        Task {
            guard epoch == session.revocationEpoch, !Task.isCancelled else { return }
            try? await repository.invalidateInventoryExtras(nodeID: id)
            guard epoch == session.revocationEpoch, !Task.isCancelled else { return }
            await model.loadDetails()
        }
    }

    private func reload() async {
        guard visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        extrasRevision &+= 1
        await model.load()
        await session.refreshSummary()
    }

    private func move(to parentID: String) async {
        guard !pending, visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        pending = true
        let epoch = session.revocationEpoch
        defer { pending = false }
        do {
            _ = try await repository.move(id: id, input: MoveNodeInput(parentId: parentID))
            guard !Task.isCancelled, epoch == session.revocationEpoch else { return }
            CubbiHaptics.success()
            await model.load()
        } catch {
            guard !Task.isCancelled, epoch == session.revocationEpoch else { return }
            mutationError = CubbiLocalization.text("Não foi possível mover. Confira a conexão e o destino.")
        }
    }

    private func delete() async {
        guard !pending, visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        pending = true
        let epoch = session.revocationEpoch
        defer { pending = false }
        do {
            try await repository.delete(id: id)
            try await session.api.validateSession(accountID: session.accountID, generation: session.generation)
            guard !Task.isCancelled else { return }
            CubbiHaptics.success()
            dismiss()
        } catch {
            guard !Task.isCancelled, epoch == session.revocationEpoch else { return }
            mutationError = CubbiLocalization.text("Não foi possível excluir.")
        }
    }
}

@MainActor
private final class NodeDetailModel: ObservableObject {
    @Published private(set) var details: NodeDetails?
    @Published private(set) var children: [NodeListItem]?
    @Published private(set) var detailsError: String?
    @Published private(set) var childrenError: String?
    private let id: String
    private let repository: NodeRepository
    private var loadRevision = UUID()
    private var loadTask: Task<Void, Never>?
    private var detailTask: Task<Void, Never>?
    private var childTask: Task<Void, Never>?
    private var detailsRequest = UUID()
    private var childrenRequest = UUID()

    init(id: String, repository: NodeRepository) {
        self.id = id
        self.repository = repository
    }

    func cancelLoads() {
        loadTask?.cancel()
        detailTask?.cancel()
        childTask?.cancel()
        loadRevision = UUID()
        detailsRequest = UUID()
        childrenRequest = UUID()
    }

    func invalidateSnapshot() {
        revokeDisplay()
    }

    func loadAuthorizedLocal() async {
        let detailTicket = UUID()
        let childTicket = UUID()
        detailsRequest = detailTicket
        childrenRequest = childTicket
        do {
            let owns = try await repository.ownsLocalNode(id)
            guard !Task.isCancelled, detailTicket == detailsRequest, childTicket == childrenRequest else { return }
            guard owns else {
                revokeDisplay()
                return
            }
            let cached = try await repository.localDetails(for: id)
            let cachedChildren = try await repository.localChildren(of: id)
            let scope = try await repository.scopeStatus(parentId: id)
            guard !Task.isCancelled, detailTicket == detailsRequest, childTicket == childrenRequest else { return }
            details = cached
            children = !cachedChildren.isEmpty || scope != nil ? cachedChildren : nil
            detailsError = cached == nil ? CubbiLocalization.text("Não foi possível atualizar este item.") : nil
            childrenError = children == nil ? CubbiLocalization.text("Não foi possível atualizar os itens guardados.") : nil
        } catch {
            guard !Task.isCancelled, detailTicket == detailsRequest, childTicket == childrenRequest else { return }
            revokeDisplay()
        }
    }

    func load() async {
        loadTask?.cancel()
        let next = Task { await performLoad() }
        loadTask = next
        await withTaskCancellationHandler(operation: { await next.value }, onCancel: { next.cancel() })
    }

    private func performLoad() async {
        guard !Task.isCancelled else { return }
        let revision = UUID()
        loadRevision = revision
        let owns = (try? await repository.ownsLocalNode(id)) == true
        guard revision == loadRevision, !Task.isCancelled else { return }
        if owns {
            async let details: Void = loadDetails()
            async let children: Void = loadChildren()
            _ = await (details, children)
        } else {
            await loadDetails()
            guard revision == loadRevision, details != nil, !Task.isCancelled else { return }
            await loadChildren()
        }
    }

    func loadDetails() async {
        detailTask?.cancel()
        let next = Task { await performLoadDetails() }
        detailTask = next
        await withTaskCancellationHandler(operation: { await next.value }, onCancel: { next.cancel() })
    }

    private func performLoadDetails() async {
        guard !Task.isCancelled else { return }
        let request = UUID()
        detailsRequest = request
        detailsError = nil
        do {
            let cached = try await repository.localDetails(for: id)
            guard !Task.isCancelled, request == detailsRequest else { return }
            details = cached
            if cached != nil { CubbiPerformance.mark(.detailLocalDataReady) }
        } catch {
            guard !Task.isCancelled, request == detailsRequest else { return }
        }
        do {
            let refreshed = try await repository.refreshDetails(for: id)
            guard !Task.isCancelled, request == detailsRequest else { return }
            details = refreshed
        } catch {
            guard !Task.isCancelled, request == detailsRequest else { return }
            if isAccessFailure(error) { revokeDisplay(); return }
            let refreshedCache = try? await repository.localDetails(for: id)
            guard !Task.isCancelled, request == detailsRequest else { return }
            details = refreshedCache
            detailsError = CubbiLocalization.text("Não foi possível atualizar este item.")
        }
    }

    func loadChildren() async {
        childTask?.cancel()
        let next = Task { await performLoadChildren() }
        childTask = next
        await withTaskCancellationHandler(operation: { await next.value }, onCancel: { next.cancel() })
    }

    private func performLoadChildren() async {
        guard !Task.isCancelled else { return }
        let request = UUID()
        childrenRequest = request
        childrenError = nil
        do {
            let local = try await repository.localChildren(of: id)
            let status = try await repository.scopeStatus(parentId: id)
            guard !Task.isCancelled, request == childrenRequest else { return }
            if !local.isEmpty || status != nil {
                children = local
                CubbiPerformance.mark(.folderLocalDataReady)
            } else { children = nil }
        } catch {
            guard !Task.isCancelled, request == childrenRequest else { return }
        }
        do {
            let refreshed = try await repository.refreshChildren(of: id)
            guard !Task.isCancelled, request == childrenRequest else { return }
            children = refreshed
        } catch {
            guard !Task.isCancelled, request == childrenRequest else { return }
            if isAccessFailure(error) { revokeDisplay(); return }
            let fallback = try? await repository.localChildren(of: id)
            guard !Task.isCancelled, request == childrenRequest else { return }
            children = fallback
            childrenError = CubbiLocalization.text("Não foi possível atualizar os itens guardados.")
        }
    }

    private func isAccessFailure(_ error: Error) -> Bool {
        if let api = error as? APIError, [401, 403, 404].contains(api.statusCode) { return true }
        if let repository = error as? NodeRepositoryError, [.closed, .accountChanged, .accessDenied].contains(repository) { return true }
        return false
    }

    private func revokeDisplay() {
        loadTask?.cancel()
        detailTask?.cancel()
        childTask?.cancel()
        loadRevision = UUID()
        detailsRequest = UUID()
        childrenRequest = UUID()
        details = nil
        children = nil
        detailsError = CubbiLocalization.text("Este item não está mais disponível.")
        childrenError = detailsError
    }
}

enum InventoryDates {
    static func parse(_ value: String) -> Date? {
        let withFraction = ISO8601DateFormatter()
        withFraction.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return withFraction.date(from: value) ?? ISO8601DateFormatter().date(from: value)
    }

    static func display(_ value: String) -> String {
        if let date = parse(value) { return date.formatted(date: .abbreviated, time: .shortened) }
        let components = value.split(separator: "-").compactMap { Int($0) }
        if components.count == 3,
           let date = Calendar.current.date(from: DateComponents(year: components[0], month: components[1], day: components[2])) {
            return date.formatted(date: .abbreviated, time: .omitted)
        }
        return value
    }
}

