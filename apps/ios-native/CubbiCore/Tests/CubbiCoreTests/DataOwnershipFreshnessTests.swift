import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class DataOwnershipFreshnessTests: XCTestCase {
    func testPersonalMutationNeverWritesSharedTargetOrDestination() async throws {
        let own = fixture("own")
        let shared = fixture("shared-leaf", parent: "shared-root")
        let foreignDetails = details(shared, path: [.init(id: "shared-root", title: "Shared"), .init(id: shared.id, title: shared.title)])
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([own])
        let remote = OwnershipRemoteFixture(roots: [own], details: [shared.id: foreignDetails])
        let repository = NodeRepository(store: store, remote: remote)

        do {
            _ = try await repository.create(.init(parentId: shared.id, title: "New"))
            XCTFail("Foreign parent must not be writable")
        } catch NodeRepositoryError.accessDenied {}
        do {
            _ = try await repository.update(id: shared.id, input: .init(title: "New"))
            XCTFail("Foreign target must not be writable")
        } catch NodeRepositoryError.accessDenied {}
        do {
            _ = try await repository.move(id: own.id, input: .init(parentId: shared.id))
            XCTFail("Foreign destination must not be writable")
        } catch NodeRepositoryError.accessDenied {}
        do {
            _ = try await repository.move(id: shared.id, input: .init(parentId: own.id))
            XCTFail("Foreign source must not be writable")
        } catch NodeRepositoryError.accessDenied {}
        do {
            try await repository.delete(id: shared.id)
            XCTFail("Foreign target must not be deleted")
        } catch NodeRepositoryError.accessDenied {}
        let writes = await remote.writes
        XCTAssertTrue(writes.isEmpty)

        _ = try await repository.create(.init(parentId: nil, title: "Own root"))
        let allowed = await remote.writes
        XCTAssertEqual(allowed, ["create"])
    }

    func testAuthoritativeRemovalClosesPriorDetailTicketAndPublishesEpochTransitions() async throws {
        let root = fixture("root")
        let child = fixture("child", parent: root.id)
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([child], parentId: root.id)
        let oldDetails = details(child, path: [.init(id: root.id, title: root.title), .init(id: child.id, title: child.title)])
        try await store.saveDetails(oldDetails, expectedID: child.id)
        let remote = OwnershipRemoteFixture(roots: [], details: [child.id: oldDetails], delayDetails: true)
        let repository = NodeRepository(store: store, remote: remote)
        let stream = await repository.imageAccessChanges()
        var iterator = stream.makeAsyncIterator()
        let initial = await iterator.next()
        XCTAssertEqual(initial?.revocationInProgress, false)
        let request = Task { try await repository.refreshDetails(for: child.id) }
        await remote.waitUntilDetailStarted()

        let roots = try await repository.refreshRoots()
        XCTAssertTrue(roots.isEmpty)
        let started = await iterator.next()
        let finished = await iterator.next()
        XCTAssertEqual(started?.revocationInProgress, true)
        XCTAssertEqual(finished?.revocationInProgress, false)
        XCTAssertEqual(started?.revocations, finished?.revocations)
        await remote.releaseDetail()
        do {
            _ = try await request.value
            XCTFail("Prior detail response must not return after authoritative removal")
        } catch NodeRepositoryError.superseded {}
        let cached = try await repository.localDetails(for: child.id)
        let found = try await repository.localSearch("child")
        XCTAssertNil(cached)
        XCTAssertTrue(found.data.isEmpty)
    }

    func testPersistedAccessBarrierBlocksOlderScopeAndMutationWrites() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("old")
        try await store.reconcileRoots([root])
        let oldRevision = try await store.reserveRevision()
        try await store.removeDeniedOrDeleted(root.id)
        let accepted = try await store.reconcileRoots([root], revision: oldRevision)
        XCTAssertFalse(accepted)
        try await store.applyCreated(fixture("late").node, accessTicket: oldRevision)
        let roots = try await store.roots()
        XCTAssertTrue(roots.isEmpty)
    }

    func testAuthoritativeScopeSnapshotRejectsInterveningMembershipChange() async throws {
        let store = try NodeStore(accountID: "owner")
        let first = fixture("first")
        let newer = fixture("newer")
        try await store.reconcileRoots([first])
        let snapshot = try await store.authoritativeScopeSnapshot(parentID: nil)
        try await store.reconcileRoots([first,newer])
        let accepted = try await store.reconcileRoots([first], revokesMembership: false, expectedScopeRevision: snapshot.revision)
        XCTAssertFalse(accepted)
        let roots = try await store.roots()
        XCTAssertEqual(roots.map(\.id), [first.id,newer.id])
    }

    func testPropertyFreshnessAndSevenDayTTLDoNotTreatStalePropertiesAsCurrent() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("root", childrenCount: 1)
        let item = fixture("item", parent: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([item], parentId: root.id)
        let now = Date()
        let old = now.addingTimeInterval(-600)
        let itemDetails = details(item, path: [.init(id: root.id, title: root.title), .init(id: item.id, title: item.title)],
            property: .object(["value": .object(["type": .string("text"), "text": .string("keyword")])]))
        try await store.saveDetails(itemDetails, expectedID: item.id, now: old)
        let coverage = try await store.readCoverage(staleBefore: now.addingTimeInterval(-300), now: now)
        XCTAssertEqual(coverage.cachedDetailNodes, 1)
        XCTAssertEqual(coverage.freshDetailNodes, 0)
        XCTAssertTrue(coverage.isSearchPartial)
        let staleButRetained = try await store.search("keyword", now: now)
        XCTAssertEqual(staleButRetained.data.map(\.id), [item.id])
        let later = now.addingTimeInterval(7 * 86_400 + 1)
        let expired = try await store.search("keyword", now: later)
        let expiredDetails = try await store.details(for: item.id, now: later)
        XCTAssertTrue(expired.data.isEmpty)
        XCTAssertNil(expiredDetails)
        try await store.evictExpiredDetails(now: later)
        let evicted = try await store.detailFetchedAt(item.id)
        XCTAssertNil(evicted)
    }

    func testBackgroundDetailRefreshIsBoundedAndResumes() async throws {
        let store = try NodeStore(accountID: "owner")
        let roots = (0..<3).map { fixture("root-\($0)") }
        try await store.reconcileRoots(roots)
        let values = Dictionary(uniqueKeysWithValues: roots.map { root in
            (root.id, details(root, path: [.init(id: root.id, title: root.title)]))
        })
        let remote = OwnershipRemoteFixture(roots: roots, details: values)
        let repository = NodeRepository(store: store, remote: remote)
        let first = try await repository.synchronizeOwnedScopes(maxScopes: 0, maxDetails: 100)
        XCTAssertEqual(first.attemptedDetails, 2)
        XCTAssertEqual(first.refreshedDetails, 2)
        XCTAssertEqual(first.coverage.freshDetailNodes, 2)
        XCTAssertTrue(first.coverage.isSearchPartial)
        let last = try await repository.synchronizeOwnedScopes(maxScopes: 0)
        XCTAssertEqual(last.attemptedDetails, 1)
        XCTAssertEqual(last.coverage.freshDetailNodes, 3)
        XCTAssertFalse(last.coverage.isSearchPartial)
    }

    func testOptimizedSearchPaginationScopeAndCanonicalPathsRemainAuthoritative() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("root", childrenCount: 2)
        let other = fixture("other", childrenCount: 1)
        let folder = fixture("folder", parent: root.id, childrenCount: 520)
        let rare = fixture("rare-result", parent: root.id)
        let foreignScope = fixture("rare-other", parent: other.id)
        let children = (0..<520).map { fixture("ordinary-\($0)", parent: folder.id) }
        try await store.reconcileRoots([root,other])
        try await store.reconcileChildren([folder,rare], parentId: root.id)
        try await store.reconcileChildren([foreignScope], parentId: other.id)
        try await store.reconcileChildren(children, parentId: folder.id)

        let rareGlobal = try await store.search("rare")
        let rareScoped = try await store.search("rare", rootId: root.id)
        let broad = try await store.search("ordinary", rootId: root.id, limit: 20, offset: 500)
        let emptyPage = try await store.search("ordinary", rootId: root.id, limit: 20, offset: 600)
        let short = try await store.search("or", rootId: folder.id)
        XCTAssertEqual(rareGlobal.meta.total, 2)
        XCTAssertEqual(rareScoped.data.map(\.id), [rare.id])
        XCTAssertEqual(broad.meta.total, 520)
        XCTAssertEqual(broad.data.count, 20)
        XCTAssertEqual(emptyPage.meta.total, 520)
        XCTAssertTrue(emptyPage.data.isEmpty)
        XCTAssertEqual(short.meta.total, 520)
        XCTAssertTrue(broad.data.allSatisfy { $0.ancestors.map(\.id) == [root.id,folder.id] })

        try await store.reconcileRoots([other])
        let removedFolder = try await store.children(of: folder.id)
        let removedSearch = try await store.search("ordinary", rootId: root.id)
        let remaining = try await store.search("rare")
        let removedOwnership = try await store.containsOwnedNode(folder.id)
        XCTAssertFalse(removedOwnership)
        XCTAssertTrue(removedFolder.isEmpty)
        XCTAssertEqual(removedSearch.meta.total, 0)
        XCTAssertEqual(remaining.data.map(\.id), [foreignScope.id])
    }

    func testIdenticalScopeRefreshKeepsDetailsIndexAndAdvancesConflictRevision() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("root", childrenCount: 1)
        let child = fixture("child", parent: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([child], parentId: root.id)
        let now = Date()
        let cached = details(child, path: [.init(id: root.id, title: root.title), .init(id: child.id, title: child.title)],
            property: .object(["value": .object(["type": .string("text"), "text": .string("keep-index")])]))
        try await store.saveDetails(cached, expectedID: child.id, now: now)
        let staleRevision = try await store.reserveRevision()
        try await store.reconcileChildren([child], parentId: root.id)
        let after = try await store.details(for: child.id, now: now)
        let search = try await store.search("keep-index", now: now)
        let fetched = try await store.detailFetchedAt(child.id)
        XCTAssertEqual(after, cached)
        XCTAssertEqual(search.data.map(\.id), [child.id])
        XCTAssertEqual(fetched?.timeIntervalSince1970 ?? 0, now.timeIntervalSince1970, accuracy: 0.001)
        let stale = try await store.saveDetails(cached, expectedID: child.id, revision: staleRevision, now: now)
        XCTAssertEqual(stale, .stale)
    }

    func testAdditiveRefreshStillPrunesAfterRemoteParentChange() async throws {
        let store = try NodeStore(accountID: "owner")
        let first = fixture("first", childrenCount: 1)
        let second = fixture("second", childrenCount: 1)
        let child = fixture("child", parent: first.id, childrenCount: 1)
        let leaf = fixture("leaf", parent: child.id)
        try await store.reconcileRoots([first,second])
        try await store.reconcileChildren([child], parentId: first.id)
        try await store.reconcileChildren([leaf], parentId: child.id)
        let oldRevision = try await store.reserveRevision()
        let moved = fixture(child.id, parent: second.id, childrenCount: 1)
        try await store.reconcileChildren([moved], parentId: second.id)
        let oldChildren = try await store.children(of: first.id)
        let movedChildren = try await store.children(of: second.id)
        let leafSearch = try await store.search("leaf", rootId: second.id)
        XCTAssertTrue(oldChildren.isEmpty)
        XCTAssertEqual(movedChildren.map(\.id), [child.id])
        XCTAssertEqual(leafSearch.data.first?.ancestors.map(\.id), [second.id,child.id])
        try await store.reconcileChildren([child], parentId: first.id, revision: oldRevision)
        let afterStale = try await store.children(of: first.id)
        XCTAssertTrue(afterStale.isEmpty)
        try await store.reconcileRoots([first])
        let denied = try await store.search("leaf")
        let absent = try await store.containsOwnedNode(child.id)
        XCTAssertTrue(denied.data.isEmpty)
        XCTAssertFalse(absent)
    }

    private func fixture(_ id: String, parent: String? = nil, childrenCount: Int = 0) -> NodeListItem {
        .init(node: .init(id: id, parentId: parent, title: id, description: nil, metadata: [:],
            childrenCount: childrenCount, sortKey: id, createdAt: "2026-12-01", updatedAt: "2026-12-01"),
            thumbnailUrl: nil, ancestors: [])
    }

    private func details(_ item: NodeListItem, path: [NodePathItem], property: JSONValue? = nil) -> NodeDetails {
        .init(node: item.node, path: path, images: [], properties: property.map { [$0] } ?? [], reminders: [], history: [])
    }
}

private actor OwnershipRemoteFixture: NodeRemoteService {
    private let rootValues: [NodeListItem]
    private let detailsValues: [String: NodeDetails]
    private let delayDetails: Bool
    private(set) var writes: [String] = []
    private var detailWaiter: CheckedContinuation<Void, Never>?
    private var detailStarted = false
    private var observers: [CheckedContinuation<Void, Never>] = []

    init(roots: [NodeListItem], details: [String: NodeDetails], delayDetails: Bool = false) {
        rootValues = roots
        detailsValues = details
        self.delayDetails = delayDetails
    }

    func validateAccount(_ accountID: String) throws {
        guard accountID == "owner" else { throw NodeRepositoryError.accountChanged }
    }

    func roots() -> [NodeListItem] { rootValues }
    func children(of parentId: String) throws -> [NodeListItem] { throw NodeRepositoryError.invalidResponse }
    func recent(limit: Int) throws -> [NodeListItem] { throw NodeRepositoryError.invalidResponse }
    func details(for id: String) async throws -> NodeDetails {
        guard let response = detailsValues[id] else { throw NodeRepositoryError.invalidResponse }
        if delayDetails {
            await withCheckedContinuation { continuation in
                detailWaiter = continuation
                detailStarted = true
                let pending = observers
                observers.removeAll()
                pending.forEach { $0.resume() }
            }
        }
        return response
    }
    func waitUntilDetailStarted() async {
        if detailStarted { return }
        await withCheckedContinuation { observers.append($0) }
    }
    func releaseDetail() {
        detailWaiter?.resume()
        detailWaiter = nil
    }
    func search(_ query: String, rootId: String?, limit: Int, offset: Int) throws -> NodeSearchResult { throw NodeRepositoryError.invalidResponse }

    func create(_ input: CreateNodeInput) -> Node {
        writes.append("create")
        return .init(id: "created", parentId: input.parentId, title: input.title, description: nil, metadata: [:],
            childrenCount: 0, sortKey: "created", createdAt: "2026-12-02", updatedAt: "2026-12-02")
    }
    func update(id: String, input: UpdateNodeInput) throws -> Node {
        writes.append("update")
        throw NodeRepositoryError.invalidResponse
    }
    func move(id: String, input: MoveNodeInput) throws -> Node {
        writes.append("move")
        throw NodeRepositoryError.invalidResponse
    }
    func delete(id: String) throws { writes.append("delete") }
}
