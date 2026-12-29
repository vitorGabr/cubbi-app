import CubbiCore
import SwiftUI

struct InventorySearchView: View {
    let repository: NodeRepository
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
    @State private var showCreate = false
    @State private var requestID = UUID()
    private let pageSize = 40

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
                if !roots.isEmpty {
                    Picker("Ambiente", selection: $scopeID) {
                        Text("Todos os ambientes").tag(String?.none)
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
                            Button("Limpar") { recent = [] }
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
                                    recent.removeAll { $0 == term }
                                } label: { Image(systemName: "xmark") }
                                    .buttonStyle(.plain)
                                    .accessibilityLabel("Remover busca")
                            }
                        }
                    }
                } else {
                    if source == "device" {
                        Text("Resultados deste dispositivo")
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
                        Text("\(total) resultados")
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
                        .simultaneousGesture(TapGesture().onEnded { remember() })
                    }
                    if results.isEmpty && !busy {
                        CubbiEmptyState(
                            title: String(localized: "Nenhum resultado"),
                            message: String(localized: "Se este item ainda não estiver cadastrado, adicione-o."),
                            systemImage: "magnifyingglass",
                            actionTitle: String(localized: "Cadastrar item"),
                            action: { showCreate = true }
                        )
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
        .task {
            if let local = try? await repository.localRoots() { roots = local }
            if let remote = try? await repository.refreshRoots(), !Task.isCancelled { roots = remote }
        }
        .sheet(isPresented: $showCreate) {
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
        busy = false
        guard !key.query.isEmpty else { return }
        busy = true
        defer { if request == requestID { busy = false } }

        do {
            let local = try await repository.localSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: 0)
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            results = local.data
            total = local.meta.total
            source = "device"
            nextOffset = local.meta.total > local.data.count ? local.data.count : nil
        } catch {
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
        }

        do {
            try await Task.sleep(nanoseconds: 300_000_000)
            let remote = try await repository.remoteSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: 0)
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            results = remote.data
            total = remote.meta.total
            source = "server"
            nextOffset = remote.meta.total > remote.data.count && !remote.data.isEmpty ? remote.meta.offset + remote.data.count : nil
        } catch is CancellationError {
        } catch {
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            await recoverLocalResults(key, request: request)
            errorMessage = String(localized: "Busca online indisponível. Os resultados deste dispositivo podem estar incompletos.")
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
            if source == "device" {
                page = try await repository.localSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: offset)
            } else {
                page = try await repository.remoteSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: offset)
            }
            guard !Task.isCancelled, request == requestID, key == searchKey else { return }
            let seen = Set(results.map(\.id))
            results.append(contentsOf: page.data.filter { !seen.contains($0.id) })
            let next = page.meta.offset + page.data.count
            nextOffset = next < page.meta.total && !page.data.isEmpty ? next : nil
            total = page.meta.total
        } catch {
            guard request == requestID, key == searchKey else { return }
            await recoverLocalResults(key, request: request)
            errorMessage = String(localized: "Não foi possível carregar mais resultados.")
        }
    }

    private func recoverLocalResults(_ key: SearchKey, request: UUID) async {
        guard request == requestID, key == searchKey else { return }
        results = []
        total = 0
        nextOffset = nil
        source = "device"
        guard let local = try? await repository.localSearch(key.query, rootId: key.scopeID, limit: pageSize, offset: 0),
              request == requestID, key == searchKey, !Task.isCancelled else { return }
        results = local.data
        total = local.meta.total
        nextOffset = local.meta.total > local.data.count ? local.data.count : nil
    }

    private func remember() {
        guard !trimmedQuery.isEmpty else { return }
        let term = trimmedQuery
        recent.removeAll { $0.caseInsensitiveCompare(term) == .orderedSame }
        recent.insert(term, at: 0)
        recent = Array(recent.prefix(10))
    }
}

private struct SearchKey: Equatable {
    let query: String
    let scopeID: String?
}
