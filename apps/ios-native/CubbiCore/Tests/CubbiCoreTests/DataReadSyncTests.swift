import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class DataReadSyncTests: XCTestCase {
    func testBoundedReadSyncResumesAndSkipsKnownLeaves() async throws {
        let store = try NodeStore(accountID: "owner")
        let roots = (0..<5).map { syncNode("root-\($0)", children: 1) }
        var levels: [String: [NodeListItem]] = [:]
        for root in roots {
            let folder = syncNode(root.id + "-folder", parent: root.id, children: 1)
            let leaf = syncNode(root.id + "-leaf", parent: folder.id)
            levels[root.id] = [folder]
            levels[folder.id] = [leaf]
        }
        try await store.reconcileRoots(roots)
        let remote = SyncRemote(levels: levels)
        let repository = NodeRepository(store: store, remote: remote)

        let first = try await repository.synchronizeOwnedScopes(maxScopes: 3, concurrency: 99)
        XCTAssertEqual(first.attemptedScopes, 3)
        XCTAssertEqual(first.refreshedScopes, 3)
        XCTAssertEqual(first.failedScopes, 0)
        XCTAssertGreaterThan(first.coverage.pendingContainerScopes, 0)
        let maxParallel = await remote.maximumConcurrent
        XCTAssertLessThanOrEqual(maxParallel, 2)

        let second = try await repository.synchronizeOwnedScopes(maxScopes: 100, concurrency: 2)
        XCTAssertEqual(second.attemptedScopes, 7)
        XCTAssertEqual(second.refreshedScopes, 7)
        XCTAssertEqual(second.coverage.reachableNodes, 15)
        XCTAssertEqual(second.coverage.pendingContainerScopes, 0)
        XCTAssertTrue(second.coverage.isCurrentForKnownTree)
        XCTAssertTrue(second.coverage.isSearchPartial)
        let childCalls = await remote.requestedIDs
        XCTAssertEqual(Set(childCalls), Set(levels.keys))
        XCTAssertEqual(childCalls.count, 10)
        let done = try await repository.synchronizeOwnedScopes()
        XCTAssertEqual(done.attemptedScopes, 0)
    }

    func testReadSyncSkipsOversizedScopesAndDoesNotRetryFailureInSameRun() async throws {
        let store = try NodeStore(accountID: "owner")
        let failed = syncNode("failed", children: 1)
        let okay = syncNode("okay", children: 1)
        let large = syncNode("large", children: 501)
        try await store.reconcileRoots([failed, okay, large])
        let remote = SyncRemote(levels: [okay.id: [syncNode("leaf", parent: okay.id)]], failing: [failed.id])
        let repository = NodeRepository(store: store, remote: remote)
        let progress = try await repository.synchronizeOwnedScopes(maxScopes: 8)
        XCTAssertEqual(progress.attemptedScopes, 2)
        XCTAssertEqual(progress.failedScopes, 1)
        XCTAssertEqual(progress.refreshedScopes, 1)
        XCTAssertEqual(progress.coverage.pendingContainerScopes, 2)
        XCTAssertEqual(progress.coverage.oversizedContainerScopes, 1)
        let requested = await remote.requestedIDs
        XCTAssertEqual(Set(requested), Set([failed.id, okay.id]))
        XCTAssertEqual(requested.count, 2)
    }

    func testCancellationDiscardsLateReadSyncResponse() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = syncNode("room", children: 1)
        try await store.reconcileRoots([root])
        let remote = SyncRemote(levels: [root.id: [syncNode("leaf", parent: root.id)]], delay: 300_000_000)
        let repository = NodeRepository(store: store, remote: remote)
        let run = Task { try await repository.synchronizeOwnedScopes() }
        await remote.waitForRequest()
        run.cancel()
        do {
            _ = try await run.value
            XCTFail("Read synchronization should respect cancellation")
        } catch is CancellationError {}
        let cached = try await repository.localChildren(of: root.id)
        XCTAssertTrue(cached.isEmpty)
        let coverage = try await repository.inventoryReadCoverage()
        XCTAssertEqual(coverage.pendingContainerScopes, 1)
    }

    func testAccountInvalidationPreventsLaterSyncPersistence() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let store = try NodeStore(accountID: "owner", directory: directory)
        let root = syncNode("room", children: 1)
        try await store.reconcileRoots([root])
        let remote = SyncRemote(levels: [root.id: [syncNode("leaf", parent: root.id)]], delay: 80_000_000)
        let repository = NodeRepository(store: store, remote: remote)
        let run = Task { try await repository.synchronizeOwnedScopes() }
        await remote.waitForRequest()
        try await repository.invalidate()
        do {
            _ = try await run.value
            XCTFail("Old account sync must not return")
        } catch NodeRepositoryError.closed {}
        let reopened = try NodeStore(accountID: "owner", directory: directory)
        let roots = try await reopened.roots()
        let children = try await reopened.children(of: root.id)
        XCTAssertTrue(roots.isEmpty)
        XCTAssertTrue(children.isEmpty)
        try await reopened.invalidate()
    }

    func testOwnedUpcomingEndpointProvenanceSurvivesFirstCoverageExpansion() async throws {
        let store = try NodeStore(accountID: "owner")
        let reminder = NodeReminder(id: "r", nodeId: "leaf", nodeTitle: "Item", scheduledAt: "2099-12-01T00:00:00Z",
            timezone: "UTC", kind: .confirm, repeatDays: [], status: .active, createdAt: "2026-12-01", updatedAt: "2026-12-01")
        let revision = try await store.reserveRevision()
        try await store.cacheOwnedUpcomingReminders([reminder], limit: 5, revision: revision)
        let first = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertEqual(first, [reminder])
        let root = syncNode("root", children: 1)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([syncNode("leaf", parent: root.id)], parentId: root.id)
        let crawled = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertEqual(crawled, [reminder])
        try await store.removeDeniedOrDeleted(root.id)
        let revoked = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertNil(revoked)
    }

    func testOwnedRecentSnapshotDoesNotSynthesizeMembershipOrExceedSevenDays() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let store = try NodeStore(accountID: "owner", directory: directory)
        let unknown = syncNode("leaf", parent: "uncrawled-folder", ancestry: [
            .init(id: "uncrawled-root", title: "Room"),
            .init(id: "uncrawled-folder", title: "Folder")
        ])
        let revision = try await store.reserveRevision()
        try await store.reconcileOwnedRecent([unknown], limit: 100, revision: revision, now: now)
        let recent = try await store.recent(limit: 100, now: now)
        XCTAssertEqual(recent, [unknown])
        let own = try await store.ownedNode(unknown.id)
        let search = try await store.search("leaf")
        XCTAssertNil(own)
        XCTAssertTrue(search.data.isEmpty)
        await store.closeKeepingCache()
        let other = try NodeStore(accountID: "other", directory: directory)
        let otherRecent = try await other.recent(limit: 100, now: now)
        XCTAssertTrue(otherRecent.isEmpty)
        let reopened = try NodeStore(accountID: "owner", directory: directory)
        let persisted = try await reopened.recent(limit: 100, now: now.addingTimeInterval(100))
        XCTAssertEqual(persisted, [unknown])
        let expired = try await reopened.recent(limit: 100, now: now.addingTimeInterval(7 * 86_400 + 1))
        XCTAssertTrue(expired.isEmpty)
        try await reopened.invalidate()
        try await other.invalidate()
    }

    func testOwnedInsightSnapshotWithoutLocalTreeInvalidatesOnMutationAndRevocation() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = syncNode("room", children: 1)
        let item = syncNode("leaf", parent: root.id, ancestry: [.init(id: root.id, title: root.title)])
        let insights = InventoryInsights(today: "2026-12-29",
            value: .init(totalCents: 150, pricedItems: 1,
                environments: [.init(environment: root, totalCents: 150, pricedItems: 1)]),
            deadlines: [.init(node: item, kind: .expiry, date: "2026-12-31")],
            outOfStock: [], damaged: [])
        let revision = try await store.reserveRevision()
        try await store.cacheOwnedInsights(insights, revision: revision)
        let cached = try await store.cachedInsights()
        XCTAssertEqual(cached, insights)
        let absent = try await store.ownedNode(item.id)
        XCTAssertNil(absent)

        try await store.invalidateInventoryExtras()
        let afterMutation = try await store.cachedInsights()
        XCTAssertNil(afterMutation)
        let next = try await store.reserveRevision()
        try await store.cacheOwnedInsights(insights, revision: next)
        let refreshed = try await store.cachedInsights()
        XCTAssertEqual(refreshed, insights)
        try await store.removeDeniedOrDeleted(root.id)
        let afterDenial = try await store.cachedInsights()
        XCTAssertNil(afterDenial)
    }

    private func syncNode(_ id: String, parent: String? = nil, children: Int = 0, ancestry: [NodePathItem] = []) -> NodeListItem {
        NodeListItem(node: .init(id: id, parentId: parent, title: id, description: nil, metadata: [:],
            childrenCount: children, sortKey: id, createdAt: "2026-12-01", updatedAt: "2026-12-01"),
            thumbnailUrl: nil, ancestors: ancestry)
    }
}

private actor SyncRemote: NodeRemoteService {
    private let levels: [String: [NodeListItem]]
    private let failing: Set<String>
    private let delay: UInt64
    private var active = 0
    private(set) var maximumConcurrent = 0
    private(set) var requestedIDs: [String] = []
    private var waiters: [CheckedContinuation<Void, Never>] = []

    init(levels: [String: [NodeListItem]], failing: Set<String> = [], delay: UInt64 = 10_000_000) {
        self.levels = levels
        self.failing = failing
        self.delay = delay
    }

    func validateAccount(_ accountID: String) throws {
        guard accountID == "owner" else { throw NodeRepositoryError.accountChanged }
    }

    func children(of parentId: String) async throws -> [NodeListItem] {
        requestedIDs.append(parentId)
        active += 1
        maximumConcurrent = max(maximumConcurrent, active)
        let pending = waiters
        waiters.removeAll()
        pending.forEach { $0.resume() }
        defer { active -= 1 }
        try await Task.sleep(nanoseconds: delay)
        if failing.contains(parentId) { throw APIError(statusCode: 503, message: "Unavailable") }
        guard let items = levels[parentId] else { throw NodeRepositoryError.invalidResponse }
        return items
    }

    func waitForRequest() async {
        if !requestedIDs.isEmpty { return }
        await withCheckedContinuation { waiters.append($0) }
    }

    func roots() throws -> [NodeListItem] { throw NodeRepositoryError.invalidResponse }
    func recent(limit: Int) throws -> [NodeListItem] { throw NodeRepositoryError.invalidResponse }
    func details(for id: String) throws -> NodeDetails { throw NodeRepositoryError.invalidResponse }
    func search(_ query: String, rootId: String?, limit: Int, offset: Int) throws -> NodeSearchResult { throw NodeRepositoryError.invalidResponse }
    func create(_ input: CreateNodeInput) throws -> Node { throw NodeRepositoryError.invalidResponse }
    func update(id: String, input: UpdateNodeInput) throws -> Node { throw NodeRepositoryError.invalidResponse }
    func move(id: String, input: MoveNodeInput) throws -> Node { throw NodeRepositoryError.invalidResponse }
    func delete(id: String) throws { throw NodeRepositoryError.invalidResponse }
}
