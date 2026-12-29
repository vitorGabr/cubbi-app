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
                ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() } }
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
    @State private var checkingSelection = false
    @State private var accessDenied = false
    @State private var parentVerified = false
    @State private var browseTicket = UUID()
    @State private var query = ""
    @State private var searchRows = [NodeListItem]()
    @State private var searchSource = "device"
    @State private var searchOffset: Int?
    @State private var searchError: String?
    @State private var searchPartial = false
    @State private var searching = false
    @State private var searchTicket = UUID()

    private let pageSize = 16

    private var term: String { query.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var isSearching: Bool { !term.isEmpty }

    var body: some View {
        List {
            if let parent, !accessDenied {
                Section {
                    CubbiPrimaryButton(title: CubbiLocalization.text("Guardar em \(parent.title)"), systemImage: "checkmark",
                                       isLoading: checkingSelection) {
                        Task { await confirmSelection(parent.id) }
                    }
                    .disabled((!allowingCurrent && currentID == parent.id) || checkingSelection || creating || !parentVerified)
                    .accessibilityIdentifier("locations.confirm")
                    .listRowBackground(Color.clear)
                }
            }
            if isSearching {
                searchSection
            } else {
                browseSection
            }
        }
        .listStyle(.insetGrouped)
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always),
                    prompt: parent == nil ? "Buscar local" : "Buscar neste local")
        .refreshable {
            await load()
            if isSearching { await performSearch(term) }
        }
        .task { await load() }
        .task(id: term) { await performSearch(term) }
        .alert(parent == nil ? "Criar ambiente" : "Criar local", isPresented: $showCreate) {
            TextField("Nome", text: $title)
            Button("Criar") { Task { await create() } }
                .disabled(creating || accessDenied || title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
                          title.trimmingCharacters(in: .whitespacesAndNewlines).count > 200 ||
                          ambiguousTitle == title.trimmingCharacters(in: .whitespacesAndNewlines))
            Button("Cancelar", role: .cancel) { title = "" }
        }
    }

    @ViewBuilder private var browseSection: some View {
        if let errorMessage {
            Section {
                if rows != nil { CubbiOfflineBanner(message: errorMessage) }
                else { CubbiErrorState(message: errorMessage, retry: { Task { await load() } }) }
            }
        }
        if let rows, !accessDenied {
            let available = rows.filter { PersonalSearchVerification.permitted($0, scopeID: parent?.id, excludedID: excludedID) }
            Section {
                ForEach(available, id: \.id) { row in locationLink(row) }
                if available.isEmpty {
                    Text(parent == nil ? "Nenhum ambiente cadastrado." : "Nenhum local dentro deste ambiente.")
                        .font(.subheadline)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                Button { showCreate = true } label: {
                    Label(parent == nil ? "Criar ambiente" : "Criar local", systemImage: "plus.circle")
                }
                .disabled(checkingSelection || creating)
            }
        } else if errorMessage == nil {
            Section { CubbiLoadingState() }
        }
        if creating {
            Section { ProgressView("Criando…") }
        }
    }

    @ViewBuilder private var searchSection: some View {
        Section {
            if accessDenied {
                CubbiErrorState(message: searchError ?? errorMessage ?? CubbiLocalization.text("Este local não está mais disponível."),
                                retry: {
                                    Task { await load(); await performSearch(term) }
                                })
            } else {
                if searchSource == "device" {
                    Text("Resultados deste dispositivo. A lista pode estar incompleta.")
                        .font(.footnote).foregroundStyle(CubbiColors.secondaryForeground)
                } else if searchPartial {
                    Text("Alguns resultados ainda não puderam ser confirmados.")
                        .font(.footnote).foregroundStyle(CubbiColors.secondaryForeground)
                }
                if let searchError { CubbiOfflineBanner(message: searchError) }
                if searching {
                    HStack(spacing: 10) {
                        ProgressView().controlSize(.small)
                        Text("Buscando locais…").font(.footnote)
                    }
                }
                ForEach(searchRows, id: \.id) { row in locationLink(row) }
                if searchRows.isEmpty && !searching {
                    if searchOffset != nil {
                        Text("Nenhum local disponível nesta página.")
                            .font(.subheadline).foregroundStyle(CubbiColors.secondaryForeground)
                    } else if searchError != nil || searchSource == "device" || searchPartial {
                        Text("Nenhum local confirmado.")
                            .font(.subheadline).foregroundStyle(CubbiColors.secondaryForeground)
                    } else {
                        CubbiEmptyState(title: CubbiLocalization.text("Nenhum local encontrado"),
                                        message: CubbiLocalization.text("Tente outro nome ou volte à lista de locais."),
                                        systemImage: "magnifyingglass")
                    }
                }
                if searchOffset != nil && !searching {
                    Button("Carregar mais") { Task { await loadMore() } }
                        .frame(maxWidth: .infinity)
                }
                if searchError != nil && !searching {
                    Button("Tentar novamente") { Task { await performSearch(term) } }
                }
            }
        }
    }

    private func locationLink(_ row: NodeListItem) -> some View {
        NavigationLink(value: LocationDestination(id: row.id, title: row.title)) {
            InventoryNodeRow(item: row)
        }
        .disabled(creating || checkingSelection)
        .accessibilityIdentifier("inventory.location.\(row.id)")
    }

    private func confirmSelection(_ id: String) async {
        guard !checkingSelection, !creating, !accessDenied,
              allowingCurrent || id != currentID else { return }
        checkingSelection = true
        defer { checkingSelection = false }
        do {
            guard let owned = try await repository.ownedNode(id),
                  PersonalSearchVerification.permitted(owned, scopeID: nil, excludedID: excludedID) else {
                revoke()
                return
            }
            select(NodePathItem(id: owned.id, title: owned.title))
        } catch {
            revoke()
        }
    }

    private func load() async {
        let ticket = UUID()
        browseTicket = ticket
        errorMessage = nil
        do {
            if let parent {
                guard let owned = try await repository.ownedNode(parent.id),
                      PersonalSearchVerification.permitted(owned, scopeID: nil, excludedID: excludedID) else {
                    if ticket == browseTicket { revoke() }
                    return
                }
                guard !Task.isCancelled, ticket == browseTicket else { return }
                parentVerified = true
            }
            let local: [NodeListItem]
            if let parent { local = try await repository.localChildren(of: parent.id) }
            else { local = try await repository.localRoots() }
            let status = try await repository.scopeStatus(parentId: parent?.id)
            guard !Task.isCancelled, ticket == browseTicket else { return }
            if !accessDenied && (!local.isEmpty || status != nil) {
                rows = local
            }
        } catch {
            guard !Task.isCancelled, ticket == browseTicket else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
        }
        do {
            let refreshed: [NodeListItem]
            if let parent {
                refreshed = try await repository.refreshChildren(of: parent.id)
                guard let owned = try await repository.ownedNode(parent.id),
                      PersonalSearchVerification.permitted(owned, scopeID: nil, excludedID: excludedID) else {
                    if ticket == browseTicket { revoke() }
                    return
                }
            } else {
                refreshed = try await repository.refreshRoots()
            }
            guard !Task.isCancelled, ticket == browseTicket else { return }
            accessDenied = false
            rows = refreshed
        } catch {
            guard !Task.isCancelled, ticket == browseTicket else { return }
            if ExtrasAccessFailure.isDenied(error) {
                revoke()
                return
            }
            if let parent, (try? await repository.ownedNode(parent.id)) == nil { revoke(); return }
            if (error as? NodeRepositoryError) == .superseded {
                do {
                    let local: [NodeListItem]
                    if let parent { local = try await repository.localChildren(of: parent.id) }
                    else { local = try await repository.localRoots() }
                    guard !Task.isCancelled, ticket == browseTicket else { return }
                    rows = local
                } catch { rows = nil }
            }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar os locais.")
        }
    }

    private func performSearch(_ value: String) async {
        let ticket = UUID()
        searchTicket = ticket
        searchRows = []
        searchOffset = nil
        searchError = nil
        searchSource = "device"
        searchPartial = false
        searching = false
        guard !value.isEmpty, !accessDenied else { return }
        searching = true
        defer { if ticket == searchTicket { searching = false } }

        do {
            if let parent {
                guard let owned = try await repository.ownedNode(parent.id),
                      PersonalSearchVerification.permitted(owned, scopeID: nil, excludedID: excludedID) else {
                    if ticket == searchTicket { revoke() }
                    return
                }
            }
            let local = try await repository.localSearch(value, rootId: parent?.id, limit: pageSize, offset: 0)
            let verified = PersonalSearchVerification.filterTrustedLocal(local.data, scopeID: parent?.id, excludedID: excludedID)
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            searchRows = verified.rows
            searchPartial = verified.partial
            let next = local.meta.offset + local.data.count
            searchOffset = next < local.meta.total && !local.data.isEmpty ? next : nil
        } catch {
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
        }

        do {
            try await Task.sleep(nanoseconds: 300_000_000)
            let remote = try await repository.remoteSearchPage(value, rootId: parent?.id, limit: pageSize, offset: 0)
            let verified = try await PersonalSearchVerification.verify(remote.result.data, repository: repository,
                                                                        scopeID: parent?.id, excludedID: excludedID, allowRefresh: true)
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            searchRows = verified.rows
            searchSource = "server"
            searchOffset = remote.nextOffset
            searchPartial = remote.isFiltered || verified.partial
        } catch {
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            await recoverSearch(value, ticket: ticket)
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            searchError = CubbiLocalization.text("Busca online indisponível.")
        }
    }

    private func loadMore() async {
        guard let offset = searchOffset, !searching, !accessDenied else { return }
        let ticket = searchTicket
        let value = term
        searching = true
        defer { if ticket == searchTicket { searching = false } }
        do {
            let pageRows: [NodeListItem]
            let next: Int?
            let partial: Bool
            if searchSource == "device" {
                let local = try await repository.localSearch(value, rootId: parent?.id, limit: pageSize, offset: offset)
                let verified = PersonalSearchVerification.filterTrustedLocal(local.data, scopeID: parent?.id, excludedID: excludedID)
                let consumed = local.meta.offset + local.data.count
                next = consumed < local.meta.total && !local.data.isEmpty ? consumed : nil
                pageRows = verified.rows
                partial = verified.partial
            } else {
                let remote = try await repository.remoteSearchPage(value, rootId: parent?.id, limit: pageSize, offset: offset)
                let verified = try await PersonalSearchVerification.verify(remote.result.data, repository: repository,
                                                                            scopeID: parent?.id, excludedID: excludedID, allowRefresh: true)
                next = remote.nextOffset
                pageRows = verified.rows
                partial = remote.isFiltered || verified.partial
            }
            let retained = try await PersonalSearchVerification.verify(searchRows, repository: repository, scopeID: parent?.id,
                                                                         excludedID: excludedID, allowRefresh: false)
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            let existing = Set(retained.rows.map(\.id))
            searchRows = retained.rows + pageRows.filter { !existing.contains($0.id) }
            searchOffset = next
            searchPartial = searchPartial || partial || retained.partial
            searchError = nil
        } catch {
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            await recoverSearch(value, ticket: ticket)
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            searchError = CubbiLocalization.text("Não foi possível carregar mais locais.")
        }
    }

    private func recoverSearch(_ value: String, ticket: UUID) async {
        searchRows = []
        searchOffset = nil
        searchSource = "device"
        do {
            let local = try await repository.localSearch(value, rootId: parent?.id, limit: pageSize, offset: 0)
            let verified = PersonalSearchVerification.filterTrustedLocal(local.data, scopeID: parent?.id, excludedID: excludedID)
            guard !Task.isCancelled, ticket == searchTicket, value == term else { return }
            searchRows = verified.rows
            searchPartial = true
            let consumed = local.meta.offset + local.data.count
            searchOffset = consumed < local.meta.total && !local.data.isEmpty ? consumed : nil
        } catch {
            if ExtrasAccessFailure.isDenied(error), ticket == searchTicket { revoke() }
        }
    }

    private func revoke() {
        browseTicket = UUID()
        searchTicket = UUID()
        rows = nil
        searchRows = []
        searchOffset = nil
        searching = false
        accessDenied = true
        parentVerified = false
        showCreate = false
        errorMessage = CubbiLocalization.text("Este local não está mais disponível.")
        searchError = errorMessage
    }

    private func create() async {
        let value = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !creating, !accessDenied, !value.isEmpty, value.count <= 200, ambiguousTitle != value else { return }
        if let parent {
            guard let owned = try? await repository.ownedNode(parent.id),
                  PersonalSearchVerification.permitted(owned, scopeID: nil, excludedID: excludedID) else {
                revoke()
                return
            }
        }
        creating = true
        defer { creating = false }
        do {
            let created = try await repository.create(CreateNodeInput(
                parentId: parent?.id, title: value, metadata: ["icon": .string("caixa-aberta")]
            ))
            title = ""
            ambiguousTitle = nil
            guard let owned = try await repository.ownedNode(created.id),
                  PersonalSearchVerification.permitted(owned, scopeID: parent?.id, excludedID: excludedID) else {
                ambiguousTitle = value
                errorMessage = CubbiLocalization.text("O local foi criado, mas não foi possível confirmar o acesso. Atualize a lista.")
                return
            }
            select(NodePathItem(id: owned.id, title: owned.title))
            CubbiHaptics.success()
        } catch {
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            if let api = error as? APIError, (400..<500).contains(api.statusCode), api.statusCode != 408 { ambiguousTitle = nil }
            else { ambiguousTitle = value }
            await load()
            if !accessDenied {
                errorMessage = CubbiLocalization.text("Não foi possível confirmar a criação. Confira a lista antes de tentar novamente.")
            }
        }
    }
}

enum PersonalSearchVerification {
    struct Result: Sendable {
        let rows: [NodeListItem]
        let partial: Bool
    }

    static func permitted(_ item: NodeListItem, scopeID: String?, excludedID: String?) -> Bool {
        if let excludedID, item.id == excludedID || item.ancestors.contains(where: { $0.id == excludedID }) {
            return false
        }
        if let scopeID {
            return item.id != scopeID && item.ancestors.contains(where: { $0.id == scopeID })
        }
        return true
    }

    static func filterTrustedLocal(_ rows: [NodeListItem], scopeID: String?, excludedID: String?) -> Result {
        let visible = rows.filter { permitted($0, scopeID: scopeID, excludedID: excludedID) }
        return Result(rows: visible, partial: visible.count != rows.count)
    }

    static func verify(_ candidates: [NodeListItem], repository: NodeRepository, scopeID: String?,
                       excludedID: String?, allowRefresh: Bool) async throws -> Result {
        var confirmed: [NodeListItem] = []
        var pendingProof: [NodeListItem] = []
        var partial = false

        for candidate in candidates {
            try Task.checkCancellation()
            guard permitted(candidate, scopeID: scopeID, excludedID: excludedID) else { partial = true; continue }
            if let owned = try await repository.ownedNode(candidate.id),
               permitted(owned, scopeID: scopeID, excludedID: excludedID),
               pathMatches(owned, candidate) {
                confirmed.append(owned)
            } else if allowRefresh {
                pendingProof.append(candidate)
            } else {
                partial = true
            }
        }

        for candidate in pendingProof {
            try Task.checkCancellation()
            do {
                let details = try await repository.refreshDetails(for: candidate.id)
                guard let owned = try await repository.ownedNode(details.node.id),
                      permitted(owned, scopeID: scopeID, excludedID: excludedID) else {
                    partial = true
                    continue
                }
                confirmed.append(owned)
            } catch {
                if let api = error as? APIError {
                    if api.statusCode == 401 { throw error }
                    if api.statusCode == 403 || api.statusCode == 404 { partial = true; continue }
                }
                if let repositoryError = error as? NodeRepositoryError {
                    if repositoryError == .closed || repositoryError == .accountChanged { throw error }
                    if repositoryError == .accessDenied || repositoryError == .superseded { partial = true; continue }
                }
                if error is CancellationError { throw error }
                partial = true
                break
            }
        }

        let confirmedIDs = Set(confirmed.map(\.id))
        var result: [NodeListItem] = []
        var seen = Set<String>()
        for candidate in candidates where confirmedIDs.contains(candidate.id) {
            try Task.checkCancellation()
            guard seen.insert(candidate.id).inserted else { continue }
            if let owned = try await repository.ownedNode(candidate.id),
               permitted(owned, scopeID: scopeID, excludedID: excludedID) {
                result.append(owned)
            } else {
                partial = true
            }
        }
        return Result(rows: result, partial: partial || result.count != candidates.count)
    }

    private static func pathMatches(_ lhs: NodeListItem, _ rhs: NodeListItem) -> Bool {
        lhs.parentId == rhs.parentId && lhs.ancestors.map(\.id) == rhs.ancestors.map(\.id)
    }
}
