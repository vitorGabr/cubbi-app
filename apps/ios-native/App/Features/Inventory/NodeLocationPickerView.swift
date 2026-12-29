import CubbiCore
import SwiftUI

struct NodeLocationPickerView: View {
    let repository: NodeRepository
    let excludedID: String?
    let currentID: String?
    var allowingCurrent = false
    let select: (NodePathItem) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            LocationLevelView(
                repository: repository,
                parent: nil,
                excludedID: excludedID,
                currentID: currentID,
                allowingCurrent: allowingCurrent,
                select: select
            )
            .navigationTitle("Escolher local")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Fechar") { dismiss() }
                }
            }
            .navigationDestination(for: LocationDestination.self) { destination in
                LocationLevelView(
                    repository: repository,
                    parent: NodePathItem(id: destination.id, title: destination.title),
                    excludedID: excludedID,
                    currentID: currentID,
                    allowingCurrent: allowingCurrent,
                    select: select
                )
                .navigationTitle(destination.title)
            }
        }
    }
}

private struct LocationDestination: Hashable {
    let id: String
    let title: String
}

private struct LocationLevelView: View {
    let repository: NodeRepository
    let parent: NodePathItem?
    let excludedID: String?
    let currentID: String?
    let allowingCurrent: Bool
    let select: (NodePathItem) -> Void
    @State private var rows: [NodeListItem]?
    @State private var errorMessage: String?
    @State private var showCreate = false
    @State private var title = ""
    @State private var creating = false
    @State private var ambiguousTitle: String?

    var body: some View {
        Group {
            if let rows {
                List {
                    if let parent {
                        Section {
                            CubbiPrimaryButton(title: String(localized: "Guardar em \(parent.title)"), systemImage: "checkmark") {
                                Task {
                                    if (try? await repository.ownsLocalNode(parent.id)) == true { select(parent) }
                                    else { self.rows = nil; errorMessage = String(localized: "Este local não está mais disponível.") }
                                }
                            }
                            .disabled(!allowingCurrent && currentID == parent.id)
                            .listRowBackground(Color.clear)
                        }
                    }
                    if let errorMessage { CubbiOfflineBanner(message: errorMessage) }
                    Section {
                        ForEach(rows.filter { $0.id != excludedID }, id: \.id) { row in
                            NavigationLink(value: LocationDestination(id: row.id, title: row.title)) {
                                InventoryNodeRow(item: row)
                            }
                        }
                        Button { showCreate = true } label: {
                            Label(parent == nil ? "Criar ambiente" : "Criar local", systemImage: "plus.circle")
                        }
                    }
                }
                .listStyle(.insetGrouped)
                .refreshable { await load() }
            } else if let errorMessage {
                CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
            } else {
                CubbiLoadingState()
            }
        }
        .task { await load() }
        .alert(parent == nil ? "Criar ambiente" : "Criar local", isPresented: $showCreate) {
            TextField("Nome", text: $title)
            Button("Criar") { Task { await create() } }
                .disabled(creating || title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || ambiguousTitle == title.trimmingCharacters(in: .whitespacesAndNewlines))
            Button("Cancelar", role: .cancel) { title = "" }
        }
    }

    private func load() async {
        errorMessage = nil
        do {
            let local: [NodeListItem]
            if let parent {
                local = try await repository.localChildren(of: parent.id)
            } else {
                local = try await repository.localRoots()
            }
            let status = try await repository.scopeStatus(parentId: parent?.id)
            guard !Task.isCancelled else { return }
            if !local.isEmpty || status != nil { rows = local } else { rows = nil }
        } catch {
            guard !Task.isCancelled else { return }
        }
        do {
            let refreshed: [NodeListItem]
            if let parent {
                refreshed = try await repository.refreshChildren(of: parent.id)
            } else {
                refreshed = try await repository.refreshRoots()
            }
            guard !Task.isCancelled else { return }
            rows = refreshed
        } catch {
            guard !Task.isCancelled else { return }
            if let parent, (try? await repository.ownsLocalNode(parent.id)) != true { rows = nil }
            else if let api = error as? APIError, [401, 403, 404].contains(api.statusCode) { rows = nil }
            errorMessage = String(localized: "Não foi possível atualizar os locais.")
        }
    }

    private func create() async {
        let value = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !creating, !value.isEmpty, value.count <= 200, ambiguousTitle != value else { return }
        if let parent, (try? await repository.ownsLocalNode(parent.id)) != true {
            rows = nil
            errorMessage = String(localized: "Este local não está mais disponível.")
            return
        }
        creating = true
        defer { creating = false }
        do {
            let created = try await repository.create(CreateNodeInput(
                parentId: parent?.id, title: value, metadata: ["icon": .string("caixa-aberta")]
            ))
            title = ""
            ambiguousTitle = nil
            select(NodePathItem(id: created.id, title: created.title))
            CubbiHaptics.success()
        } catch {
            if let api = error as? APIError, (400..<500).contains(api.statusCode), api.statusCode != 408 { ambiguousTitle = nil }
            else { ambiguousTitle = value }
            await load()
            errorMessage = String(localized: "Não foi possível confirmar a criação. Confira a lista antes de tentar novamente.")
        }
    }
}
