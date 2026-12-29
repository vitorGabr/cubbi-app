import CubbiCore
import SwiftUI

struct InventorySearchView: View {
    let repository: NodeRepository
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var scopeID: String?
    @State private var query = ""
    @State private var roots: [NodeListItem] = []
    @State private var results: [NodeListItem] = []
    @State private var total = 0
    @State private var source = "device"
    @State private var nextOffset: Int?
    @State private var busy = false
    @State private var errorMessage: String?
    @State private var recent: [String] = []
    @State private var historyTicket = UUID()
    @State private var historyBusy = false
    @State private var historyError: String?
    @State private var searchPartial = false
    @State private var rootsTicket = UUID()
    @State private var showCreate = false
    @State private var requestID = UUID()
    private let pageSize = 20

    init(repository: NodeRepository, initialRootID: String?) {
        self.repository = repository
        _scopeID = State(initialValue: initialRootID)
    }

    private var trimmedQuery: String {
        query.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private var searchKey: SearchKey {
        SearchKey(query: trimmedQuery, scopeID: scopeID)
    }

    var body: some View {
        List {
            Section {
                if !roots.isEmpty || scopeID != nil {
                    Picker("Ambiente", selection: $scopeID) {
                        Text("Todos os ambientes").tag(String?.none)
                        if let scopeID, !roots.contains(where: { $0.id == scopeID }) {
                            Text("Local atual").tag(Optional(scopeID))
                        }
                        ForEach(roots, id: \.id) { root in
                            Text(root.title).tag(Optional(root.id))
                        }
                    }
                    .pickerStyle(.menu)
                    .accessibilityIdentifier("search.scope")
                }
                if trimmedQuery.isEmpty {
                    if !recent.isEmpty {
                        HStack {
                            Text("Buscas recentes").font(.headline)
                            Spacer()
                            Button("Limpar") { Task { await clearHistory() } }
                                .disabled(historyBusy)
                        }
                        ForEach(recent, id: \.self) { term in
                            HStack {
                                Button {
                                    query = term
                                } label: {
                                    Label(term, systemImage: "clock")
                                }
                                .buttonStyle(.plain)
                                Spacer()
                                Button {
                                    Task { await removeHistory(term) }
                                } label: { Image(systemName: "xmark") }
                                    .buttonStyle(.plain)
                                    .accessibilityLabel("Remover busca")
                                    .disabled(historyBusy)
                            }
                        }
                    } else if !historyBusy {
                        Text("Suas buscas recentes aparecerão aqui.")
                            .font(.subheadline)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                    if let historyError {
                        CubbiOfflineBanner(message: historyError)
                        Button("Tentar novamente") { Task { await loadHistory() } }
                    }
                } else {
                    if source == "device" {
                        Text("Resultados deste dispositivo")
                            .font(.footnote)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                        if session.inventoryCoverage?.isSearchPartial != false {
                            Text("Inventário local ainda parcial.")
                                .font(.footnote)
                                .foregroundStyle(CubbiColors.secondaryForeground)
                        }
                    }
                    if searchPartial && source != "device" {
                        Text("Mostrando somente resultados confirmados da sua conta.")
                            .font(.footnote)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                    if busy {
                        HStack {
                            ProgressView().controlSize(.small)
                            Text("Buscando…").font(.footnote)
                        }
                    }
                    if let errorMessage {
                        CubbiOfflineBanner(message: errorMessage)
                    }
                    if total > 0 {
                        Text(source == "device" ? "\(total) resultados" : "\(total) resultados carregados")
                            .font(.footnote.weight(.medium))
                    }
                }
            }
            if !trimmedQuery.isEmpty {
                Section {
                    ForEach(results, id: \.id) { item in
                        NavigationLink(value: InventoryRoute.node(item.id)) {
                            InventoryNodeRow(item: item)
                        }
                        .accessibilityIdentifier("inventory.result.\(item.id)")
                        .simultaneousGesture(TapGesture().onEnded {
                            let selectedTerm = trimmedQuery
                            Task { await remember(selectedTerm) }
                        })
                    }
                    if results.isEmpty && !busy && nextOffset == nil && errorMessage == nil && !searchPartial && source == "server" {
                        CubbiEmptyState(
                            title: CubbiLocalization.text("Nenhum resultado"),
                            message: CubbiLocalization.text("Se este item ainda não estiver cadastrado, adicione-o."),
                            systemImage: "magnifyingglass",
                            actionTitle: CubbiLocalization.text("Cadastrar item"),
                            action: { showCreate = true }
                        )
                    }
                    if results.isEmpty && !busy && nextOffset == nil && (searchPartial || source == "device") {
                        Text("Nenhum resultado confirmado.")
                            .font(.footnote)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                    if results.isEmpty && !busy && nextOffset != nil {
                        Text("Nenhum resultado disponível nesta página.").font(.footnote)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                    if nextOffset != nil && !busy {
                        Button("Carregar mais") { Task { await loadMore() } }
                            .frame(maxWidth: .infinity)
                    }
                }
            }
        }
        .listStyle(.plain)
        .navigationTitle("Buscar")
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Onde você guardou?")
        .scrollDismissesKeyboard(.interactively)
        .task(id: searchKey) {
            await search(searchKey)
        }
        .task { await loadRoots() }
        .task { await loadHistory() }
        .refreshable {
            if trimmedQuery.isEmpty { await loadHistory() }
            else { await search(searchKey) }
        }
        .fullScreenCover(isPresented: $showCreate, onDismiss: { Task { await search(searchKey) } }) {
            NodeEditorView(
                repository: repository,
                kind: .item,
                initialParentID: scopeID,
                initialParentTitle: roots.first(where: { $0.id == scopeID })?.title,
                initialTitle: trimmedQuery
            )
        }
    }

    private func search(_ key: SearchKey) async {
        let request = UUID()
        requestID = request
        errorMessage = nil
        nextOffset = nil
        results = []
        total = 0
        source = "device"
        searchPartial = false
        busy = false
        guard !key.query.isEmpty else { return }
        busy = true
        defer { if request == requestID { busy = false } }

        do {
            if let scope = key.scopeID, try await repository.ownedNode(scope) == nil {
                throw NodeRepositoryError.accessDenied
            }
            let local = try await repository.localSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: 0)
            let confirmed = PersonalSearchVerification.filterTrustedLocal(local.data, scopeID: key.scopeID, excludedID: nil)
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            results = confirmed.rows
            total = confirmed.partial ? results.count : local.meta.total
            searchPartial = confirmed.partial
            source = "device"
            nextOffset = local.meta.total > local.data.count ? local.data.count : nil
            CubbiPerformance.mark(.searchLocalDataReady)
        } catch {
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            if ExtrasAccessFailure.isDenied(error) {
                clearSearch()
                errorMessage = CubbiLocalization.text("A busca não está disponível para esta conta ou local.")
                return
            }
        }

        do {
            try await Task.sleep(nanoseconds: 300_000_000)
            let remote = try await repository.remoteSearchPage(key.query, rootId: key.scopeID, limit: pageSize, offset: 0)
            let confirmed = try await PersonalSearchVerification.verify(remote.result.data, repository: repository,
                                                                         scopeID: key.scopeID, excludedID: nil, allowRefresh: true)
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            results = confirmed.rows
            total = results.count
            source = "server"
            searchPartial = confirmed.partial || remote.isFiltered
            nextOffset = remote.nextOffset
        } catch is CancellationError {
        } catch {
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            if ExtrasAccessFailure.isDenied(error) {
                clearSearch()
                errorMessage = CubbiLocalization.text("A busca não está disponível para esta conta ou local.")
            } else {
                await recoverLocal(key: key, request: request)
                guard !Task.isCancelled, request == requestID, key == searchKey else { return }
                errorMessage = CubbiLocalization.text("Busca online indisponível. Os resultados deste dispositivo podem estar incompletos.")
            }
        }
    }

    private func loadMore() async {
        guard let offset = nextOffset, !busy else { return }
        let key = searchKey
        let request = requestID
        busy = true
        defer { if request == requestID { busy = false } }
        do {
            let page: NodeSearchResult
            let serverNext: Int?
            let filtered: Bool
            let isLocal = source == "device"
            if isLocal {
                page = try await repository.localSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: offset)
                serverNext = nil
                filtered = false
            } else {
                let remote = try await repository.remoteSearchPage(key.query, rootId: key.scopeID, limit: pageSize, offset: offset)
                page = remote.result
                serverNext = remote.nextOffset
                filtered = remote.isFiltered
            }
            let confirmed: PersonalSearchVerification.Result
            if isLocal {
                confirmed = PersonalSearchVerification.filterTrustedLocal(page.data, scopeID: key.scopeID, excludedID: nil)
            } else {
                confirmed = try await PersonalSearchVerification.verify(page.data, repository: repository,
                                                                         scopeID: key.scopeID, excludedID: nil, allowRefresh: true)
            }
            let retained = try await PersonalSearchVerification.verify(results, repository: repository,
                                                                        scopeID: key.scopeID, excludedID: nil, allowRefresh: false)
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            let seen = Set(retained.rows.map(\.id))
            results = retained.rows + confirmed.rows.filter { !seen.contains($0.id) }
            searchPartial = searchPartial || confirmed.partial || retained.partial || filtered
            if isLocal {
                let next = page.meta.offset + page.data.count
                nextOffset = next < page.meta.total && !page.data.isEmpty ? next : nil
                total = searchPartial ? results.count : page.meta.total
            } else {
                nextOffset = serverNext
                total = results.count
            }
            errorMessage = nil
        } catch {
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            if ExtrasAccessFailure.isDenied(error) {
                clearSearch()
            } else {
                await recoverLocal(key: key, request: request)
                guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            }
            errorMessage = CubbiLocalization.text("Não foi possível carregar mais resultados.")
        }
    }

    private func recoverLocal(key: SearchKey, request: UUID) async {
        results = []
        total = 0
        source = "device"
        nextOffset = nil
        searchPartial = true
        do {
            let local = try await repository.localSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: 0)
            let confirmed = PersonalSearchVerification.filterTrustedLocal(local.data, scopeID: key.scopeID, excludedID: nil)
            guard request == requestID, key == searchKey, !Task.isCancelled else { return }
            results = confirmed.rows
            total = confirmed.partial ? confirmed.rows.count : local.meta.total
            nextOffset = local.meta.total > local.data.count ? local.meta.offset + local.data.count : nil
        } catch {
            if ExtrasAccessFailure.isDenied(error), request == requestID { clearSearch() }
        }
    }

    private func clearSearch() {
        requestID = UUID()
        results = []
        total = 0
        nextOffset = nil
        busy = false
        searchPartial = true
    }

    private func loadRoots() async {
        let ticket = UUID()
        rootsTicket = ticket
        do {
            let local = try await repository.localRoots()
            guard !Task.isCancelled, ticket == rootsTicket else { return }
            roots = local
        } catch {
            if ExtrasAccessFailure.isDenied(error), rootsTicket == ticket {
                roots = []
                clearSearch()
            }
        }
        do {
            let remote = try await repository.refreshRoots()
            guard !Task.isCancelled, ticket == rootsTicket else { return }
            roots = remote
            if let scope = scopeID, try await repository.ownedNode(scope) == nil {
                guard !Task.isCancelled, ticket == rootsTicket else { return }
                clearSearch()
                errorMessage = CubbiLocalization.text("A busca não está disponível para esta conta ou local.")
            }
        } catch {
            guard !Task.isCancelled, ticket == rootsTicket else { return }
            if ExtrasAccessFailure.isDenied(error) {
                roots = []
                clearSearch()
                errorMessage = CubbiLocalization.text("A busca não está disponível para esta conta ou local.")
            }
        }
    }

    private func loadHistory() async {
        guard !historyBusy else { return }
        let ticket = UUID()
        historyTicket = ticket
        historyBusy = true
        historyError = nil
        defer { if historyTicket == ticket { historyBusy = false } }
        do {
            let saved = try await repository.recentSearchTerms()
            guard !Task.isCancelled, historyTicket == ticket else { return }
            recent = saved
        } catch {
            guard !Task.isCancelled, historyTicket == ticket else { return }
            if ExtrasAccessFailure.isDenied(error) { recent = [] }
            historyError = CubbiLocalization.text("Não foi possível carregar as buscas recentes.")
        }
    }

    private func remember(_ term: String) async {
        guard !term.isEmpty else { return }
        await updateHistory { try await repository.rememberSearchTerm(term) }
    }

    private func removeHistory(_ term: String) async {
        guard !historyBusy else { return }
        await updateHistory { try await repository.removeSearchTerm(term) }
    }

    private func clearHistory() async {
        guard !historyBusy else { return }
        await updateHistory { try await repository.clearSearchTerms() }
    }

    private func updateHistory(_ operation: () async throws -> [String]) async {
        let ticket = UUID()
        historyTicket = ticket
        historyBusy = true
        historyError = nil
        defer { if historyTicket == ticket { historyBusy = false } }
        do {
            let saved = try await operation()
            guard !Task.isCancelled, historyTicket == ticket else { return }
            recent = saved
        } catch {
            guard !Task.isCancelled, historyTicket == ticket else { return }
            if ExtrasAccessFailure.isDenied(error) { recent = [] }
            historyError = CubbiLocalization.text("Não foi possível atualizar as buscas recentes.")
        }
    }

}

private struct SearchKey: Equatable {
    let query: String
    let scopeID: String?
}
