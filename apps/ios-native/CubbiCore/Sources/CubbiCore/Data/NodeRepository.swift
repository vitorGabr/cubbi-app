import Foundation

public actor NodeRepository {
    private let store: NodeStore
    private let remote: any NodeRemoteService
    private var active = true
    private var scopeVersions: [String: UInt64] = [:]
    private var mutationRevision: UInt64 = 0
    private var accessRevision: UInt64 = 0
    private var revocationsInProgress = 0
    private var mutationInProgress = false

    public init(store: NodeStore, remote: any NodeRemoteService) {
        self.store = store
        self.remote = remote
    }

    public func localRoots() async throws -> [NodeListItem] {
        let revision = try await beginLocalRead()
        let result = try await store.roots()
        try await verifyLocalRead(revision)
        return result
    }

    public func ownsLocalNode(_ id: String) async throws -> Bool {
        let revision = try await beginLocalRead()
        let result = try await store.containsOwnedNode(id)
        try await verifyLocalRead(revision)
        return result
    }

    public func localChildren(of parentId: String) async throws -> [NodeListItem] {
        let revision = try await beginLocalRead()
        let result = try await store.children(of: parentId)
        try await verifyLocalRead(revision)
        return result
    }

    public func localRecent(limit: Int = 100) async throws -> [NodeListItem] {
        let revision = try await beginLocalRead()
        let result = try await store.recent(limit: limit)
        try await verifyLocalRead(revision)
        return result
    }

    public func localDetails(for id: String) async throws -> NodeDetails? {
        let revision = try await beginLocalRead()
        let result = try await store.details(for: id)
        try await verifyLocalRead(revision)
        return result
    }

    public func localSearch(_ query: String, rootId: String? = nil, limit: Int = 50, offset: Int = 0) async throws -> NodeSearchResult {
        let revision = try await beginLocalRead()
        let result = try await store.search(query, rootId: rootId, limit: limit, offset: offset)
        try await verifyLocalRead(revision)
        return result
    }

    public func scopeStatus(parentId: String?) async throws -> NodeScopeState? {
        let revision = try await beginLocalRead()
        let result = try await store.scopeStatus(parentId: parentId)
        try await verifyLocalRead(revision)
        return result
    }

    public func refreshRoots() async throws -> [NodeListItem] {
        let ticket = try await beginRefresh("roots")
        do {
            let items = try await remote.roots()
            try await verify(ticket)
            try await store.reconcileRoots(items, revision: ticket.storeRevision)
            let result = try await store.roots()
            try await verify(ticket)
            return result
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            try await revokeAll()
            throw error
        }
    }

    public func refreshChildren(of parentId: String) async throws -> [NodeListItem] {
        let ticket = try await beginRefresh("children:" + parentId)
        do {
            guard try await store.containsOwnedNode(parentId) else { throw NodeRepositoryError.accessDenied }
            let items = try await remote.children(of: parentId)
            try await verify(ticket)
            guard try await store.reconcileChildren(items, parentId: parentId, revision: ticket.storeRevision) else {
                throw NodeRepositoryError.accessDenied
            }
            let result = try await store.children(of: parentId)
            try await verify(ticket)
            return result
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            try await revoke(parentId)
            throw error
        }
    }

    public func refreshRecent(limit: Int = 100) async throws -> [NodeListItem] {
        let limit = min(max(1, limit), 100)
        let ticket = try await beginRefresh("recent:" + String(limit))
        do {
            let items = try await remote.recent(limit: limit)
            try await verify(ticket)
            try await ensureRoots(ticket)
            try await store.reconcileRecent(items, limit: limit, revision: ticket.storeRevision)
            let result = try await store.validatedRemoteItems(items)
            try await verify(ticket)
            return result
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            try await revokeAll()
            throw error
        }
    }

    public func refreshDetails(for id: String) async throws -> NodeDetails {
        let ticket = try await beginRefresh("details:" + id)
        do {
            let details = try await remote.details(for: id)
            try await verify(ticket)
            guard details.node.id == id, details.path.last?.id == id,
                  Set(details.path.map(\.id)).count == details.path.count,
                  details.path.dropLast().last?.id == details.node.parentId else {
                throw NodeRepositoryError.invalidResponse
            }
            var result = try await store.saveDetails(details, expectedID: id, revision: ticket.storeRevision)
            if result == .unavailable {
                try await validateOwnership(of: details.path, ticket: ticket)
                result = try await store.saveDetails(details, expectedID: id, revision: ticket.storeRevision)
            }
            if result == .accessChanged {
                try await revoke(id)
                throw NodeRepositoryError.accessDenied
            }
            guard result != .unavailable, let cached = try await store.details(for: id) else {
                throw result == .stale ? NodeRepositoryError.superseded : NodeRepositoryError.accessDenied
            }
            try await verify(ticket)
            return cached
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            try await revoke(id)
            throw error
        }
    }

    public func remoteSearch(_ query: String, rootId: String? = nil, limit: Int = 50, offset: Int = 0) async throws -> NodeSearchResult {
        let ticket = try await beginRefresh("search")
        do {
            let result = try await remote.search(query, rootId: rootId, limit: min(max(1, limit), 100), offset: max(0, offset))
            try await verify(ticket)
            try await ensureRoots(ticket)
            let validated = try await store.validatedRemoteItems(result.data)
            let visible = validated.filter { item in
                guard let rootId else { return true }
                return item.id != rootId && item.ancestors.contains { $0.id == rootId }
            }
            try await verify(ticket)
            return NodeSearchResult(data: visible, meta: .init(total: visible.count == result.data.count ? result.meta.total : visible.count, limit: result.meta.limit, offset: result.meta.offset), source: result.source)
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            if let rootId { try await revoke(rootId) } else { try await revokeAll() }
            throw error
        }
    }

    public func create(_ input: CreateNodeInput) async throws -> Node {
        let access = try await beginMutation()
        defer { finishMutation() }
        let node = try await remote.create(input)
        try await verifyLocalRead(access)
        guard node.parentId == input.parentId else { throw NodeRepositoryError.invalidResponse }
        try await store.applyCreated(node)
        try await verifyLocalRead(access)
        return node
    }

    public func update(id: String, input: UpdateNodeInput) async throws -> Node {
        let access = try await beginMutation()
        defer { finishMutation() }
        let node = try await remote.update(id: id, input: input)
        try await verifyLocalRead(access)
        guard node.id == id else { throw NodeRepositoryError.invalidResponse }
        try await store.applyUpdated(node)
        try await verifyLocalRead(access)
        return node
    }

    public func move(id: String, input: MoveNodeInput) async throws -> Node {
        let access = try await beginMutation()
        defer { finishMutation() }
        let node = try await remote.move(id: id, input: input)
        try await verifyLocalRead(access)
        guard node.id == id, node.parentId == input.parentId else { throw NodeRepositoryError.invalidResponse }
        try await store.applyMoved(node)
        try await verifyLocalRead(access)
        if let parentId = node.parentId {
            _ = try? await refreshChildren(of: parentId)
        } else {
            _ = try? await refreshRoots()
        }
        try await verifyLocalRead(access)
        return node
    }

    public func delete(id: String) async throws {
        let access = try await beginMutation()
        defer { finishMutation() }
        try await remote.delete(id: id)
        try await verifyLocalRead(access)
        try await revoke(id)
    }

    public func invalidate() async throws {
        active = false
        scopeVersions.removeAll()
        try await store.invalidate()
    }

    public func closeKeepingCache() async {
        active = false
        scopeVersions.removeAll()
        await store.closeKeepingCache()
    }

    private struct RefreshTicket {
        let key: String
        let version: UInt64
        let mutationRevision: UInt64
        let accessRevision: UInt64
        let storeRevision: Int64
    }

    private func verifyAccount(allowRevocation: Bool = false) async throws {
        guard active else { throw NodeRepositoryError.closed }
        guard allowRevocation || revocationsInProgress == 0 else { throw NodeRepositoryError.superseded }
        try await remote.validateAccount(store.accountID)
        guard active else { throw NodeRepositoryError.closed }
        guard allowRevocation || revocationsInProgress == 0 else { throw NodeRepositoryError.superseded }
    }

    private func beginRefresh(_ key: String) async throws -> RefreshTicket {
        try await verifyAccount()
        let version = (scopeVersions[key] ?? 0) &+ 1
        scopeVersions[key] = version
        let mutationRevision = self.mutationRevision
        let accessRevision = self.accessRevision
        let storeRevision = try await store.reserveRevision()
        let ticket = RefreshTicket(key: key, version: version, mutationRevision: mutationRevision, accessRevision: accessRevision, storeRevision: storeRevision)
        try await verify(ticket)
        return ticket
    }

    private func verify(_ ticket: RefreshTicket) async throws {
        try await verifyAccount()
        guard scopeVersions[ticket.key] == ticket.version, mutationRevision == ticket.mutationRevision,
              accessRevision == ticket.accessRevision else {
            throw NodeRepositoryError.superseded
        }
    }

    private func beginLocalRead() async throws -> UInt64 {
        try await verifyAccount()
        return accessRevision
    }

    private func verifyLocalRead(_ revision: UInt64) async throws {
        try await verifyAccount()
        guard accessRevision == revision else { throw NodeRepositoryError.superseded }
    }

    private func revoke(_ id: String) async throws {
        try await verifyAccount(allowRevocation: true)
        accessRevision &+= 1
        revocationsInProgress += 1
        defer { revocationsInProgress -= 1 }
        do {
            try await store.removeDeniedOrDeleted(id)
        } catch {
            try? await invalidate()
            throw error
        }
    }

    private func revokeAll() async throws {
        try await verifyAccount(allowRevocation: true)
        accessRevision &+= 1
        revocationsInProgress += 1
        defer { revocationsInProgress -= 1 }
        do {
            try await store.purgeAccess()
        } catch {
            try? await invalidate()
            throw error
        }
    }

    private func ensureRoots(_ ticket: RefreshTicket) async throws {
        if try await store.scopeStatus(parentId: nil) != nil { return }
        let roots = try await remote.roots()
        try await verify(ticket)
        try await store.reconcileRoots(roots, revision: ticket.storeRevision)
        try await verify(ticket)
    }

    private func validateOwnership(of path: [NodePathItem], ticket: RefreshTicket) async throws {
        guard let root = path.first else { throw NodeRepositoryError.accessDenied }
        try await ensureRoots(ticket)
        var roots = try await store.roots()
        if !roots.contains(where: { $0.id == root.id }) {
            let refreshed = try await remote.roots()
            try await verify(ticket)
            try await store.reconcileRoots(refreshed, revision: ticket.storeRevision)
            roots = try await store.roots()
        }
        guard roots.contains(where: { $0.id == root.id }) else { throw NodeRepositoryError.accessDenied }
        for (parent, child) in zip(path, path.dropFirst()) {
            var known = try await store.children(of: parent.id)
            if !known.contains(where: { $0.id == child.id }) {
                do {
                    let refreshed = try await remote.children(of: parent.id)
                    try await verify(ticket)
                    guard try await store.reconcileChildren(refreshed, parentId: parent.id, revision: ticket.storeRevision) else {
                        throw NodeRepositoryError.accessDenied
                    }
                    known = try await store.children(of: parent.id)
                } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
                    try await revoke(parent.id)
                    throw NodeRepositoryError.accessDenied
                }
            }
            guard known.contains(where: { $0.id == child.id }) else { throw NodeRepositoryError.accessDenied }
        }
        try await verify(ticket)
    }

    private func beginMutation() async throws -> UInt64 {
        try await verifyAccount()
        guard !mutationInProgress else { throw NodeRepositoryError.mutationInProgress }
        mutationInProgress = true
        mutationRevision &+= 1
        return accessRevision
    }

    private func finishMutation() {
        mutationInProgress = false
        mutationRevision &+= 1
    }
}
