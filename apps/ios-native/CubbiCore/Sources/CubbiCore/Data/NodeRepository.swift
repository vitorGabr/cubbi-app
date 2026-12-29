import Foundation

public struct PersonalSearchPage: Sendable {
    public let result: NodeSearchResult
    public let nextOffset: Int?
    public let isFiltered: Bool
}

public struct InventorySyncProgress: Sendable, Equatable {
    public let attemptedScopes: Int
    public let refreshedScopes: Int
    public let failedScopes: Int
    public let attemptedDetails: Int
    public let refreshedDetails: Int
    public let failedDetails: Int
    public let alreadyRunning: Bool
    public let coverage: InventoryReadCoverage
}

struct InventoryExtrasTicket: Sendable {
    let accountID: String
    let accessRevision: UInt64
    let mutationRevision: UInt64
    let storeRevision: Int64
}

public actor NodeRepository {
    private let store: NodeStore
    private let remote: any NodeRemoteService
    private var active = true
    private var scopeVersions: [String: UInt64] = [:]
    private var mutationRevision: UInt64 = 0
    private var accessRevision: UInt64 = 0
    private var revocationsInProgress = 0
    private var mutationInProgress = false
    private var readSyncInProgress = false
    private var imageEpoch = InventoryImageEpoch.initial
    private var imageObservers: [UUID: AsyncStream<InventoryImageEpoch>.Continuation] = [:]

    public init(store: NodeStore, remote: any NodeRemoteService) {
        self.store = store
        self.remote = remote
    }

    public func currentImageEpoch() async throws -> InventoryImageEpoch {
        try await verifyAccount()
        return imageEpoch
    }

    public func imageAccessChanges() -> AsyncStream<InventoryImageEpoch> {
        let id = UUID()
        let (stream, continuation) = AsyncStream<InventoryImageEpoch>.makeStream(bufferingPolicy: .bufferingNewest(16))
        continuation.yield(imageEpoch)
        guard active else {
            continuation.finish()
            return stream
        }
        imageObservers[id] = continuation
        continuation.onTermination = { @Sendable [weak self] _ in
            Task { await self?.removeImageObserver(id) }
        }
        return stream
    }

    private func removeImageObserver(_ id: UUID) {
        imageObservers.removeValue(forKey: id)
    }

    func publishImageChange(revoked: Bool = false) {
        imageEpoch = InventoryImageEpoch(
            revision: imageEpoch.revision &+ 1,
            revocations: revoked ? imageEpoch.revocations &+ 1 : imageEpoch.revocations,
            active: active,
            revocationInProgress: revocationsInProgress > 0
        )
        for observer in imageObservers.values {
            observer.yield(imageEpoch)
            if !active { observer.finish() }
        }
        if !active { imageObservers.removeAll() }
    }

    private func reconcileImageMembership(
        before: [NodeListItem], after: [NodeListItem], authoritativeMembership: Bool = true
    ) {
        let changes = PrivateInventoryImagePolicy.membershipChanges(
            before: before, after: after, authoritativeMembership: authoritativeMembership
        )
        if changes.removed || changes.changed { publishImageChange(revoked: changes.removed) }
    }

    public func localRoots() async throws -> [NodeListItem] {
        let interval = CubbiPerformance.begin(.localRoots)
        var outcome: CubbiPerformance.Outcome = .failed
        defer { CubbiPerformance.end(interval, outcome: Task.isCancelled ? .cancelled : outcome) }
        let revision = try await beginLocalRead()
        let result = try await store.roots()
        try await verifyLocalRead(revision)
        outcome = .completed
        return result
    }

    public func ownsLocalNode(_ id: String) async throws -> Bool {
        let revision = try await beginLocalRead()
        let result = try await store.containsOwnedNode(id)
        try await verifyLocalRead(revision)
        return result
    }

    public func ownedNode(_ id: String) async throws -> NodeListItem? {
        let revision = try await beginLocalRead()
        let result = try await store.ownedNode(id)
        try await verifyLocalRead(revision)
        return result
    }

    public func invalidateInventoryExtras(nodeID: String? = nil) async throws {
        try await verifyAccount()
        mutationRevision &+= 1
        try await store.invalidateInventoryExtras(nodeID: nodeID)
        publishImageChange()
        try await verifyAccount()
    }

    func beginExtrasRequest(accountID: String, nodeID: String? = nil) async throws -> InventoryExtrasTicket {
        try await verifyAccount()
        guard accountID == store.accountID else { throw NodeRepositoryError.accountChanged }
        let access = accessRevision
        let mutation = mutationRevision
        if let nodeID {
            guard try await store.containsOwnedNode(nodeID) else { throw NodeRepositoryError.accessDenied }
        }
        let revision = try await store.reserveRevision()
        let ticket = InventoryExtrasTicket(accountID: accountID, accessRevision: access, mutationRevision: mutation, storeRevision: revision)
        try await verifyExtras(ticket)
        return ticket
    }

    func verifyExtras(_ ticket: InventoryExtrasTicket) async throws {
        try await verifyAccount()
        guard ticket.accountID == store.accountID else { throw NodeRepositoryError.accountChanged }
        guard ticket.accessRevision == accessRevision, ticket.mutationRevision == mutationRevision else {
            throw NodeRepositoryError.superseded
        }
    }

    func cachedUpcomingReminders(limit: Int, ticket: InventoryExtrasTicket) async throws -> [NodeReminder]? {
        try await verifyExtras(ticket)
        let result = try await store.cachedUpcomingReminders(limit: limit)
        try await verifyExtras(ticket)
        return result
    }

    func cachedInsights(ticket: InventoryExtrasTicket) async throws -> InventoryInsights? {
        try await verifyExtras(ticket)
        let result = try await store.cachedInsights()
        try await verifyExtras(ticket)
        return result
    }

    func cacheUpcomingReminders(_ reminders: [NodeReminder], limit: Int, ticket: InventoryExtrasTicket) async throws {
        try await verifyExtras(ticket)
        try? await store.cacheOwnedUpcomingReminders(reminders, limit: limit, revision: ticket.storeRevision)
        try await verifyExtras(ticket)
    }

    func cacheInsights(_ insights: InventoryInsights, ticket: InventoryExtrasTicket) async throws {
        try await verifyExtras(ticket)
        try? await store.cacheOwnedInsights(insights, revision: ticket.storeRevision)
        try await verifyExtras(ticket)
    }

    func completeExtrasMutation(ticket: InventoryExtrasTicket, nodeID: String?) async throws {
        try await verifyAccount()
        guard ticket.accountID == store.accountID, ticket.accessRevision == accessRevision else {
            throw NodeRepositoryError.accountChanged
        }
        mutationRevision &+= 1
        try await store.invalidateInventoryExtras(nodeID: nodeID)
        publishImageChange()
        try await verifyAccount()
        guard ticket.accessRevision == accessRevision else { throw NodeRepositoryError.superseded }
    }

    func extrasAccessDenied(ticket: InventoryExtrasTicket, nodeID: String?, revokeNodeAccess: Bool) async throws {
        try await verifyAccount(allowRevocation: true)
        guard ticket.accountID == store.accountID else { throw NodeRepositoryError.accountChanged }
        if let nodeID, revokeNodeAccess {
            try await revoke(nodeID)
        } else {
            accessRevision &+= 1
            mutationRevision &+= 1
            revocationsInProgress += 1
            publishImageChange(revoked: true)
            defer {
                revocationsInProgress -= 1
                if revocationsInProgress == 0, active { publishImageChange() }
            }
            do {
                try await store.invalidateInventoryExtras(nodeID: nodeID)
            } catch {
                try? await invalidate()
                throw error
            }
        }
    }

    public func recentSearchTerms() async throws -> [String] {
        let revision = try await beginLocalRead()
        let terms = try await store.recentSearchTerms()
        try await verifyLocalRead(revision)
        return terms
    }

    public func rememberSearchTerm(_ term: String) async throws -> [String] {
        let revision = try await beginLocalRead()
        let terms = try await store.rememberSearchTerm(term)
        try await verifyLocalRead(revision)
        return terms
    }

    public func removeSearchTerm(_ term: String) async throws -> [String] {
        let revision = try await beginLocalRead()
        let terms = try await store.removeSearchTerm(term)
        try await verifyLocalRead(revision)
        return terms
    }

    public func clearSearchTerms() async throws -> [String] {
        let revision = try await beginLocalRead()
        let terms = try await store.clearSearchTerms()
        try await verifyLocalRead(revision)
        return terms
    }

    public func localChildren(of parentId: String) async throws -> [NodeListItem] {
        let interval = CubbiPerformance.begin(.cachedFolder)
        var outcome: CubbiPerformance.Outcome = .failed
        defer { CubbiPerformance.end(interval, outcome: Task.isCancelled ? .cancelled : outcome) }
        let revision = try await beginLocalRead()
        let result = try await store.children(of: parentId)
        try await verifyLocalRead(revision)
        outcome = .completed
        return result
    }

    public func localRecent(limit: Int = 100) async throws -> [NodeListItem] {
        let revision = try await beginLocalRead()
        let result = try await store.recent(limit: limit)
        try await verifyLocalRead(revision)
        return result
    }

    public func localDetails(for id: String) async throws -> NodeDetails? {
        let interval = CubbiPerformance.begin(.cachedDetail)
        var outcome: CubbiPerformance.Outcome = .failed
        defer { CubbiPerformance.end(interval, outcome: Task.isCancelled ? .cancelled : outcome) }
        let revision = try await beginLocalRead()
        let result = try await store.details(for: id)
        try await verifyLocalRead(revision)
        outcome = result == nil ? .cacheMiss : .completed
        return result
    }

    public func localSearch(_ query: String, rootId: String? = nil, limit: Int = 50, offset: Int = 0) async throws -> NodeSearchResult {
        let interval = CubbiPerformance.begin(.localSearch)
        var outcome: CubbiPerformance.Outcome = .failed
        defer { CubbiPerformance.end(interval, outcome: Task.isCancelled ? .cancelled : outcome) }
        let revision = try await beginLocalRead()
        let result = try await store.search(query, rootId: rootId, limit: limit, offset: offset)
        try await verifyLocalRead(revision)
        outcome = .completed
        return result
    }

    public func scopeStatus(parentId: String?) async throws -> NodeScopeState? {
        let revision = try await beginLocalRead()
        let result = try await store.scopeStatus(parentId: parentId)
        try await verifyLocalRead(revision)
        return result
    }

    public func inventoryReadCoverage(staleAfter: TimeInterval = 300) async throws -> InventoryReadCoverage {
        let revision = try await beginLocalRead()
        let cutoff = Date().addingTimeInterval(-Self.staleWindow(staleAfter))
        let coverage = try await store.readCoverage(staleBefore: cutoff)
        try await verifyLocalRead(revision)
        return coverage
    }

    public func synchronizeOwnedScopes(maxScopes: Int = 8, concurrency: Int = 2,
                                       staleAfter: TimeInterval = 300, maxDetails: Int = 2) async throws -> InventorySyncProgress {
        try Task.checkCancellation()
        try await verifyAccount()
        if readSyncInProgress {
            let coverage = try await inventoryReadCoverage(staleAfter: staleAfter)
            return InventorySyncProgress(attemptedScopes: 0, refreshedScopes: 0, failedScopes: 0,
                                         attemptedDetails: 0, refreshedDetails: 0, failedDetails: 0,
                                         alreadyRunning: true, coverage: coverage)
        }
        readSyncInProgress = true
        defer { readSyncInProgress = false }

        let access = accessRevision
        let mutation = mutationRevision
        let budget = min(max(0, maxScopes), 8)
        let batchSize = min(max(1, concurrency), 2)
        let cutoff = Date().addingTimeInterval(-Self.staleWindow(staleAfter))
        var attempted = Set<String>()
        var refreshed = 0
        var failed = 0
        try await store.evictExpiredDetails()
        try await verifyReadSync(access: access, mutation: mutation)

        while attempted.count < budget {
            try Task.checkCancellation()
            try await verifyReadSync(access: access, mutation: mutation)
            let ids = try await store.nextReadSyncScopeIDs(
                limit: min(batchSize, budget - attempted.count), excluding: attempted, staleBefore: cutoff
            )
            try await verifyReadSync(access: access, mutation: mutation)
            guard !ids.isEmpty else { break }
            attempted.formUnion(ids)
            let results = await withTaskGroup(of: Bool.self, returning: [Bool].self) { group in
                for id in ids {
                    group.addTask {
                        do {
                            try Task.checkCancellation()
                            _ = try await self.refreshChildren(of: id)
                            try Task.checkCancellation()
                            return true
                        } catch {
                            return false
                        }
                    }
                }
                var outcomes: [Bool] = []
                for await outcome in group { outcomes.append(outcome) }
                return outcomes
            }
            try Task.checkCancellation()
            try await verifyReadSync(access: access, mutation: mutation)
            refreshed += results.filter { $0 }.count
            failed += results.filter { !$0 }.count
        }

        let detailBudget = min(max(0,maxDetails),2)
        var attemptedDetails = Set<String>()
        var refreshedDetails = 0
        var failedDetails = 0
        while attemptedDetails.count < detailBudget {
            try await verifyReadSync(access: access, mutation: mutation)
            let ids = try await store.nextReadSyncDetailIDs(
                limit: min(batchSize,detailBudget-attemptedDetails.count),
                excluding: attemptedDetails, staleBefore: cutoff
            )
            try await verifyReadSync(access: access, mutation: mutation)
            guard !ids.isEmpty else { break }
            attemptedDetails.formUnion(ids)
            let results = await withTaskGroup(of: Bool.self, returning: [Bool].self) { group in
                for id in ids {
                    group.addTask {
                        do {
                            try Task.checkCancellation()
                            _ = try await self.refreshDetails(for: id)
                            let fetchedAt = try await self.store.detailFetchedAt(id)
                            return fetchedAt.map { $0 >= cutoff && $0 <= Date() } ?? false
                        } catch { return false }
                    }
                }
                var outcomes: [Bool] = []
                for await result in group { outcomes.append(result) }
                return outcomes
            }
            try await verifyReadSync(access: access, mutation: mutation)
            refreshedDetails += results.filter { $0 }.count
            failedDetails += results.filter { !$0 }.count
        }
        let coverage = try await store.readCoverage(staleBefore: cutoff)
        try await verifyReadSync(access: access, mutation: mutation)
        return InventorySyncProgress(attemptedScopes: attempted.count, refreshedScopes: refreshed, failedScopes: failed,
                                     attemptedDetails: attemptedDetails.count, refreshedDetails: refreshedDetails, failedDetails: failedDetails,
                                     alreadyRunning: false, coverage: coverage)
    }

    public func refreshRoots() async throws -> [NodeListItem] {
        let ticket = try await beginRefresh("roots")
        do {
            let items = try await remote.roots()
            return try await replaceOwnedScope(.roots, items: items, ticket: ticket)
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
            return try await replaceOwnedScope(.children(parentId), items: items, ticket: ticket)
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            try await revoke(parentId)
            throw error
        }
    }

    private enum AuthoritativeScope: Sendable {
        case roots
        case children(String)
    }

    private func readScope(_ scope: AuthoritativeScope) async throws -> [NodeListItem] {
        switch scope {
        case .roots: try await store.roots()
        case .children(let parent): try await store.children(of: parent)
        }
    }

    private func scopeSnapshot(_ scope: AuthoritativeScope) async throws -> OwnedScopeSnapshot {
        switch scope {
        case .roots: try await store.authoritativeScopeSnapshot(parentID: nil)
        case .children(let parent): try await store.authoritativeScopeSnapshot(parentID: parent)
        }
    }

    private func saveScope(_ scope: AuthoritativeScope, items: [NodeListItem], revision: Int64, revokesMembership: Bool, expectedScopeRevision: Int64) async throws -> Bool {
        switch scope {
        case .roots: try await store.reconcileRoots(items, revision: revision, revokesMembership: revokesMembership, expectedScopeRevision: expectedScopeRevision)
        case .children(let parent): try await store.reconcileChildren(items, parentId: parent, revision: revision, revokesMembership: revokesMembership, expectedScopeRevision: expectedScopeRevision)
        }
    }

    private func replaceOwnedScope(_ scope: AuthoritativeScope, items: [NodeListItem], ticket: RefreshTicket) async throws -> [NodeListItem] {
        try await verify(ticket)
        let snapshot = try await scopeSnapshot(scope)
        let before = snapshot.items
        try await verify(ticket)
        let removes = !Set(before.map(\.id)).isSubset(of: Set(items.map(\.id)))
        if removes {
            accessRevision &+= 1
            let currentAccess = accessRevision
            revocationsInProgress += 1
            publishImageChange(revoked: true)
            defer {
                revocationsInProgress -= 1
                if revocationsInProgress == 0, active { publishImageChange() }
            }
            let revision = try await store.reserveRevision()
            try await verifyRemoval(ticket, currentAccess: currentAccess)
            guard try await saveScope(scope, items: items, revision: revision, revokesMembership: true, expectedScopeRevision: snapshot.revision) else {
                throw NodeRepositoryError.superseded
            }
            let after = try await readScope(scope)
            try await verifyRemoval(ticket, currentAccess: currentAccess)
            return after
        }

        guard try await saveScope(scope, items: items, revision: ticket.storeRevision, revokesMembership: false, expectedScopeRevision: snapshot.revision) else {
            try await verify(ticket)
            throw NodeRepositoryError.superseded
        }
        let after = try await readScope(scope)
        reconcileImageMembership(before: before, after: after)
        try await verify(ticket)
        return after
    }

    private func verifyRemoval(_ ticket: RefreshTicket, currentAccess: UInt64) async throws {
        try Task.checkCancellation()
        try await verifyAccount(allowRevocation: true)
        guard accessRevision == currentAccess, mutationRevision == ticket.mutationRevision,
              scopeVersions[ticket.key] == ticket.version else { throw NodeRepositoryError.superseded }
    }

    public func refreshRecent(limit: Int = 100) async throws -> [NodeListItem] {
        let limit = min(max(1, limit), 100)
        let ticket = try await beginRefresh("recent:" + String(limit))
        do {
            let items = try await remote.recent(limit: limit)
            try await verify(ticket)
            let before = try await store.recent(limit: limit)
            try await store.reconcileOwnedRecent(items, limit: limit, revision: ticket.storeRevision)
            let result = try await store.recent(limit: limit)
            reconcileImageMembership(before: before, after: result, authoritativeMembership: false)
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
            let before = try await store.details(for: id)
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
            if let before, PrivateInventoryImagePolicy.detailsChanged(before: before, after: cached) {
                publishImageChange()
            }
            try await verify(ticket)
            return cached
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            try await revoke(id)
            throw error
        }
    }

    public func remoteSearch(_ query: String, rootId: String? = nil, limit: Int = 50, offset: Int = 0) async throws -> NodeSearchResult {
        try await remoteSearchPage(query, rootId: rootId, limit: limit, offset: offset).result
    }

    public func remoteSearchPage(_ query: String, rootId: String? = nil, limit: Int = 50, offset: Int = 0) async throws -> PersonalSearchPage {
        let ticket = try await beginRefresh("search")
        let offset = max(0, offset)
        let limit = min(max(1, limit), 100)
        do {
            let result = try await remote.search(query, rootId: rootId, limit: limit, offset: offset)
            try await verify(ticket)
            guard result.meta.offset == offset, result.meta.total >= 0,
                  result.data.count <= limit else { throw NodeRepositoryError.invalidResponse }
            try await ensureRoots(ticket)
            let validated = try await store.validatedRemoteItems(result.data)
            let visible = validated.filter { item in
                guard let rootId else { return true }
                return item.id != rootId && item.ancestors.contains { $0.id == rootId }
            }
            try await verify(ticket)
            let (consumed, overflow) = offset.addingReportingOverflow(result.data.count)
            let nextOffset = !overflow && !result.data.isEmpty && consumed < result.meta.total ? consumed : nil
            let page = NodeSearchResult(data: visible, meta: .init(total: visible.count, limit: limit, offset: offset), source: result.source)
            return PersonalSearchPage(result: page, nextOffset: nextOffset, isFiltered: visible.count != result.data.count)
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            if let rootId { try await revoke(rootId) } else { try await revokeAll() }
            throw error
        }
    }

    public func create(_ input: CreateNodeInput) async throws -> Node {
        let ticket = try await beginMutation()
        defer { finishMutation() }
        if let parentId = input.parentId { try await requirePersonalOwnership(parentId) }
        try await verifyLocalRead(ticket.access)
        let node = try await remote.create(input)
        try await verifyLocalRead(ticket.access)
        guard node.parentId == input.parentId else { throw NodeRepositoryError.invalidResponse }
        try await store.applyCreated(node, accessTicket: ticket.storeRevision)
        try await verifyLocalRead(ticket.access)
        return node
    }

    public func update(id: String, input: UpdateNodeInput) async throws -> Node {
        let ticket = try await beginMutation()
        defer { finishMutation() }
        try await requirePersonalOwnership(id)
        try await verifyLocalRead(ticket.access)
        let node = try await remote.update(id: id, input: input)
        try await verifyLocalRead(ticket.access)
        guard node.id == id else { throw NodeRepositoryError.invalidResponse }
        try await store.applyUpdated(node, accessTicket: ticket.storeRevision)
        try await verifyLocalRead(ticket.access)
        return node
    }

    public func move(id: String, input: MoveNodeInput) async throws -> Node {
        let ticket = try await beginMutation()
        defer { finishMutation() }
        try await requirePersonalOwnership(id)
        if let parentId = input.parentId { try await requirePersonalOwnership(parentId) }
        if let afterId = input.afterId { try await requirePersonalOwnership(afterId) }
        try await verifyLocalRead(ticket.access)
        let node = try await remote.move(id: id, input: input)
        try await verifyLocalRead(ticket.access)
        guard node.id == id, node.parentId == input.parentId else { throw NodeRepositoryError.invalidResponse }
        try await store.applyMoved(node, accessTicket: ticket.storeRevision)
        try await verifyLocalRead(ticket.access)
        if let parentId = node.parentId {
            _ = try? await refreshChildren(of: parentId)
        } else {
            _ = try? await refreshRoots()
        }
        try await verifyLocalRead(ticket.access)
        return node
    }

    public func delete(id: String) async throws {
        let ticket = try await beginMutation()
        defer { finishMutation() }
        try await requirePersonalOwnership(id)
        try await verifyLocalRead(ticket.access)
        try await remote.delete(id: id)
        try await verifyLocalRead(ticket.access)
        try await revoke(id)
    }

    private func requirePersonalOwnership(_ id: String) async throws {
        try await verifyAccount()
        if try await store.containsOwnedNode(id) { return }
        _ = try await refreshDetails(for: id)
        guard try await store.containsOwnedNode(id) else { throw NodeRepositoryError.accessDenied }
    }

    public func invalidate() async throws {
        active = false
        scopeVersions.removeAll()
        publishImageChange(revoked: true)
        try await store.invalidate()
    }

    public func closeKeepingCache() async {
        active = false
        scopeVersions.removeAll()
        publishImageChange(revoked: true)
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
        try Task.checkCancellation()
        try await verifyAccount()
        try Task.checkCancellation()
        guard scopeVersions[ticket.key] == ticket.version, mutationRevision == ticket.mutationRevision,
              accessRevision == ticket.accessRevision else {
            throw NodeRepositoryError.superseded
        }
    }

    private static func staleWindow(_ seconds: TimeInterval) -> TimeInterval {
        guard seconds.isFinite else { return 300 }
        return min(max(0, seconds), 7 * 24 * 60 * 60)
    }

    private func verifyReadSync(access: UInt64, mutation: UInt64) async throws {
        try Task.checkCancellation()
        try await verifyAccount()
        guard accessRevision == access, mutationRevision == mutation else { throw NodeRepositoryError.superseded }
        try Task.checkCancellation()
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
        publishImageChange(revoked: true)
        defer {
            revocationsInProgress -= 1
            if revocationsInProgress == 0, active { publishImageChange() }
        }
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
        publishImageChange(revoked: true)
        defer {
            revocationsInProgress -= 1
            if revocationsInProgress == 0, active { publishImageChange() }
        }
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
        _ = try await replaceOwnedScope(.roots, items: roots, ticket: ticket)
        try await verify(ticket)
    }

    private func validateOwnership(of path: [NodePathItem], ticket: RefreshTicket) async throws {
        guard let root = path.first else { throw NodeRepositoryError.accessDenied }
        try await ensureRoots(ticket)
        var roots = try await store.roots()
        if !roots.contains(where: { $0.id == root.id }) {
            let refreshed = try await remote.roots()
            roots = try await replaceOwnedScope(.roots, items: refreshed, ticket: ticket)
            try await verify(ticket)
        }
        guard roots.contains(where: { $0.id == root.id }) else { throw NodeRepositoryError.accessDenied }
        for (parent, child) in zip(path, path.dropFirst()) {
            var known = try await store.children(of: parent.id)
            if !known.contains(where: { $0.id == child.id }) {
                do {
                    let refreshed = try await remote.children(of: parent.id)
                    known = try await replaceOwnedScope(.children(parent.id), items: refreshed, ticket: ticket)
                    try await verify(ticket)
                } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
                    try await revoke(parent.id)
                    throw NodeRepositoryError.accessDenied
                }
            }
            guard known.contains(where: { $0.id == child.id }) else { throw NodeRepositoryError.accessDenied }
        }
        try await verify(ticket)
    }

    private struct MutationTicket {
        let access: UInt64
        let storeRevision: Int64
    }

    private func beginMutation() async throws -> MutationTicket {
        try await verifyAccount()
        guard !mutationInProgress else { throw NodeRepositoryError.mutationInProgress }
        mutationInProgress = true
        mutationRevision &+= 1
        let access = accessRevision
        do {
            let revision = try await store.reserveRevision()
            try await verifyLocalRead(access)
            return .init(access: access, storeRevision: revision)
        } catch {
            finishMutation()
            throw error
        }
    }

    private func finishMutation() {
        mutationInProgress = false
        mutationRevision &+= 1
        publishImageChange()
    }
}
