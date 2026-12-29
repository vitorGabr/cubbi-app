import CubbiCore
import SwiftUI

struct InventoryCollectionView: View {
    enum Kind: Equatable {
        case environments
        case items
    }

    let repository: NodeRepository
    let kind: Kind
    @State private var rows: [NodeListItem]?
    @State private var errorMessage: String?
    @State private var selectedForEdit: Node?
    @State private var selectedForDelete: Node?
    @State private var showCreate = false
    @State private var loadingID = UUID()

    var body: some View {
        Group {
            if let rows {
                List {
                    if let errorMessage {
                        CubbiOfflineBanner(message: errorMessage)
                    }
                    if rows.isEmpty {
                        CubbiEmptyState(
                            title: CubbiLocalization.text("Nada por aqui ainda"),
                            message: CubbiLocalization.text("Adicione informações para começar."),
                            systemImage: "shippingbox",
                            actionTitle: CubbiLocalization.text("Adicionar"),
                            action: { showCreate = true }
                        )
                    } else {
                        Section {
                            ForEach(rows, id: \.id) { item in
                                NavigationLink(value: InventoryRoute.node(item.id)) {
                                    InventoryNodeRow(item: item)
                                }
                                .contextMenu { actions(for: item.node) }
                            }
                        } header: {
                            Text(kind == .items && rows.count == 100 ? "100+ itens" : "\(rows.count)")
                        }
                    }
                }
                .listStyle(.insetGrouped)
                .refreshable { await load() }
            } else if let errorMessage {
                CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
            } else {
                CubbiLoadingState(title: CubbiLocalization.text("Carregando…"))
            }
        }
        .navigationTitle(kind == .environments ? Text("Meus ambientes") : Text("Todos os itens"))
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button { showCreate = true } label: { Image(systemName: "plus") }
                    .accessibilityLabel("Adicionar")
            }
        }
        .task { await load() }
        .sheet(isPresented: $showCreate, onDismiss: refresh) {
            NodeEditorView(repository: repository, kind: kind == .environments ? .environment : .item)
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
                    do {
                        try await repository.delete(id: item.id)
                        await load()
                        CubbiHaptics.success()
                    } catch {
                        errorMessage = CubbiLocalization.text("Não foi possível excluir.")
                    }
                }
            }
            Button("Cancelar", role: .cancel) {}
        } message: { item in
            Text("Isso exclui \(item.title).")
        }
    }

    @ViewBuilder private func actions(for node: Node) -> some View {
        Button { selectedForEdit = node } label: { Label("Editar", systemImage: "pencil") }
        Button(role: .destructive) { selectedForDelete = node } label: { Label("Excluir", systemImage: "trash") }
    }

    private func refresh() {
        Task { await load() }
    }

    private func load() async {
        let request = UUID()
        loadingID = request
        errorMessage = nil
        do {
            let local: [NodeListItem]
            switch kind {
            case .environments:
                local = try await repository.localRoots()
            case .items:
                local = try await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            }
            guard !Task.isCancelled, request == loadingID else { return }
            rows = local
        } catch {
            guard !Task.isCancelled, request == loadingID else { return }
        }
        do {
            let remote: [NodeListItem]
            switch kind {
            case .environments: remote = try await repository.refreshRoots()
            case .items: remote = try await repository.refreshRecent(limit: 100).filter { $0.parentId != nil }
            }
            guard !Task.isCancelled, request == loadingID else { return }
            rows = remote
        } catch {
            guard !Task.isCancelled, request == loadingID else { return }
            switch kind {
            case .environments: rows = try? await repository.localRoots()
            case .items: rows = try? await repository.localRecent(limit: 100).filter { $0.parentId != nil }
            }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar.")
        }
    }
}
