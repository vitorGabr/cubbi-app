import CubbiCore
import SwiftUI

struct InventoryCollectionView: View {
    enum Kind: Equatable {
        case environments
        case items
    }

    let repository: NodeRepository
    let kind: Kind
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var visibleEpoch: UInt64?
    @State private var createdEnvironmentID: String?
    @State private var showCreatedEnvironment = false
    @State private var deleting = false
    @State private var suppressDismissRefresh = false
    @State private var rows: [NodeListItem]?
    @State private var errorMessage: String?
    @State private var selectedForEdit: Node?
    @State private var selectedForDelete: Node?
    @State private var showCreate = false
    @State private var loadingID = UUID()
    @State private var revocationTask: Task<Void, Never>?
    @State private var activeLoad: Task<Void, Never>?

    var body: some View {
        Group {
            if visibleEpoch == session.revocationEpoch, !session.revocationInProgress, let rows {
                List {
                    if let errorMessage {
                        CubbiOfflineBanner(message: errorMessage)
                    }
                    if !rows.isEmpty, kind == .items {
                        NavigationLink(value: InventoryRoute.search(nil)) {
                            Label("Buscar um item", systemImage: "magnifyingglass")
                        }
                    }
                    if rows.isEmpty {
                        CubbiEmptyState(
                            title: CubbiLocalization.text("Nada por aqui ainda"),
                            message: CubbiLocalization.text("Adicione informações para começar."),
                            systemImage: "shippingbox",
                            actionTitle: CubbiLocalization.text("Adicionar"),
                            action: { createdEnvironmentID = nil; showCreate = true }
                        )
                    } else {
                        Section {
                            ForEach(rows, id: \.id) { item in
                                NavigationLink(value: InventoryRoute.node(item.id)) {
                                    if kind == .environments {
                                        InventoryEnvironmentCollectionRow(item: item)
                                    } else {
                                        InventoryNodeRow(item: item, showsDisclosure: false)
                                    }
                                }
                                .contextMenu { actions(for: item.node) }
                            }
                        } header: {
                            if kind == .environments {
                                Text("\(rows.count) ambientes · \(environmentItemCount(rows)) itens")
                            } else if rows.count == 100 {
                                Text("100+ itens")
                            } else if rows.count == 1 {
                                Text("1 item")
                            } else {
                                Text("\(rows.count) itens")
                            }
                        }
                    }
                    if kind == .environments, !rows.isEmpty {
                        Button { createdEnvironmentID = nil; showCreate = true } label: { Label("Novo ambiente", systemImage: "plus.circle") }
                    }
                }
                .listStyle(.insetGrouped)
                .refreshable { await load() }
            } else if visibleEpoch == session.revocationEpoch, !session.revocationInProgress, let errorMessage {
                CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
            } else {
                CubbiLoadingState(title: CubbiLocalization.text("Carregando…"))
            }
        }
        .navigationTitle(kind == .environments ? Text("Meus ambientes") : Text("Todos os itens"))
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button { createdEnvironmentID = nil; showCreate = true } label: { Image(systemName: "plus") }
                    .accessibilityLabel("Adicionar")
                    .disabled(session.revocationInProgress || visibleEpoch != session.revocationEpoch)
            }
        }
        .task { await load() }
        .onChange(of: session.revocationEpoch) { _ in
            revocationTask?.cancel()
            activeLoad?.cancel()
            loadingID = UUID()
            rows = nil
            errorMessage = nil
            selectedForDelete = nil
            suppressDismissRefresh = selectedForEdit != nil || showCreate
            selectedForEdit = nil
            showCreate = false
            createdEnvironmentID = nil
            showCreatedEnvironment = false
            if !session.revocationInProgress { revocationTask = Task { await load(localOnly: true) } }
        }
        .onDisappear { revocationTask?.cancel(); activeLoad?.cancel() }
        .sheet(isPresented: $showCreate, onDismiss: {
            let suppressed = suppressDismissRefresh
            refresh()
            if !suppressed, createdEnvironmentID != nil { showCreatedEnvironment = true }
        }) {
            NodeEditorView(repository: repository, kind: kind == .environments ? .environment : .item,
                           onEnvironmentCreated: { createdEnvironmentID = $0.id })
        }
        .navigationDestination(isPresented: $showCreatedEnvironment) {
            if let id = createdEnvironmentID {
                NodeDetailView(id: id, repository: repository)
            }
        }
        .sheet(isPresented: Binding(get: { selectedForEdit != nil }, set: { if !$0 { selectedForEdit = nil } }), onDismiss: refresh) {
            if let selectedForEdit {
                NodeEditorView(repository: repository, kind: kind == .environments ? .environment : .item, existing: selectedForEdit)
            }
        }
        .confirmationDialog("Excluir?", isPresented: Binding(
            get: { selectedForDelete != nil }, set: { if !$0 { selectedForDelete = nil } }
        ), titleVisibility: .visible, presenting: selectedForDelete) { item in
            Button("Excluir", role: .destructive) {
                Task {
                    guard !deleting else { return }
                    deleting = true
                    defer { deleting = false }
                    let epoch = session.revocationEpoch
                    do {
                        try await repository.delete(id: item.id)
                        guard !Task.isCancelled, session.revocationEpoch == epoch else { return }
                        await load()
                        CubbiHaptics.success()
                    } catch {
                        guard session.revocationEpoch == epoch, !Task.isCancelled else { return }
                        if ExtrasAccessFailure.isDenied(error) { await load(localOnly: true) }
                        errorMessage = CubbiLocalization.text("Não foi possível excluir.")
                    }
                }
            }
            Button("Cancelar", role: .cancel) {}
        } message: { item in
            Text("Isso exclui \(item.title). Os objetos guardados nele também podem ser afetados.")
        }
    }

    @ViewBuilder private func actions(for node: Node) -> some View {
        Button {
            createdEnvironmentID = node.id
            showCreatedEnvironment = true
        } label: { Label("Abrir", systemImage: "arrow.up.right.square") }
        Button { selectedForEdit = node } label: { Label("Editar", systemImage: "pencil") }
        Button(role: .destructive) { selectedForDelete = node } label: { Label("Excluir", systemImage: "trash") }
    }

    private func environmentItemCount(_ rows: [NodeListItem]) -> Int {
        rows.reduce(0) { total, row in
            let (sum, overflow) = total.addingReportingOverflow(max(0, row.childrenCount))
            return overflow ? Int.max : sum
        }
    }

    private func refresh() {
        if suppressDismissRefresh { suppressDismissRefresh = false; return }
        guard visibleEpoch == session.revocationEpoch, !session.revocationInProgress else { return }
        Task { await load() }
    }

    private func load(localOnly: Bool = false) async {
        activeLoad?.cancel()
        let next = Task { await performLoad(localOnly: localOnly) }
        activeLoad = next
        await withTaskCancellationHandler(operation: { await next.value }, onCancel: { next.cancel() })
    }

    private func performLoad(localOnly: Bool) async {
        guard !Task.isCancelled else { return }
        let request = UUID()
        loadingID = request
        guard !session.revocationInProgress else { return }
        let epoch = session.revocationEpoch
        if visibleEpoch != epoch { rows = nil }
        visibleEpoch = epoch
        errorMessage = nil
        do {
            let local: [NodeListItem]
            switch kind {
            case .environments:
                local = try await repository.localRoots()
            case .items:
                local = try await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            }
            guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
            if kind == .environments {
                let scope = try await repository.scopeStatus(parentId: nil)
                guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
                rows = !local.isEmpty || scope != nil ? local : nil
            } else {
                rows = !local.isEmpty ? local : nil
            }
        } catch {
            guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
        }
        if localOnly {
            if rows == nil { errorMessage = CubbiLocalization.text("Não foi possível atualizar.") }
            return
        }
        do {
            let remote: [NodeListItem]
            switch kind {
            case .environments: remote = try await repository.refreshRoots()
            case .items: remote = try await repository.refreshRecent(limit: 100).filter { $0.parentId != nil }
            }
            guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
            rows = remote
        } catch {
            guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
            let fallback: [NodeListItem]?
            switch kind {
            case .environments: fallback = try? await repository.localRoots()
            case .items: fallback = try? await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            }
            guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
            if let fallback, fallback.isEmpty {
                let authoritativeEmpty: Bool
                if kind == .environments {
                    authoritativeEmpty = (try? await repository.scopeStatus(parentId: nil)) != nil
                } else {
                    authoritativeEmpty = false
                }
                guard !Task.isCancelled, request == loadingID, session.revocationEpoch == epoch else { return }
                rows = authoritativeEmpty ? fallback : nil
            } else {
                rows = fallback
            }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar.")
        }
    }
}

private struct InventoryEnvironmentCollectionRow: View {
    let item: NodeListItem

    var body: some View {
        HStack(spacing: 12) {
            let icon = item.metadata["icon"]?.stringValue ?? "caixa-aberta"
            Cubbi3DIcon(name: icon, size: 44)
                .padding(6)
                .background(CubbiEnvironmentIcon.tint(for: icon), in: RoundedRectangle(cornerRadius: 14))
            VStack(alignment: .leading, spacing: 4) {
                Text(item.title).font(CubbiTypography.bodyStrong)
                if item.childrenCount == 0 {
                    Text("Nenhum item").font(CubbiTypography.caption)
                } else if item.childrenCount == 1 {
                    Text("1 item").font(CubbiTypography.caption)
                } else {
                    Text("\(item.childrenCount) itens").font(CubbiTypography.caption)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
    }
}
