import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class DataExtrasCacheTests: XCTestCase {
    func testOwnedReminderSnapshotPersistsByAccountForSevenDays() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let store = try NodeStore(accountID: "owner", directory: directory)
        let root = cacheNode("room")
        let child = cacheNode("item", parent: root.id)
        let reminder = cacheReminder(child.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([child], parentId: root.id)
        try await store.cacheUpcomingReminders([reminder], limit: 5, now: now)
        await store.closeKeepingCache()

        let other = try NodeStore(accountID: "other", directory: directory)
        let otherValues = try await other.cachedUpcomingReminders(limit: 5, now: now)
        XCTAssertNil(otherValues)
        let reopened = try NodeStore(accountID: "owner", directory: directory)
        let nextDay = try await reopened.cachedUpcomingReminders(limit: 5, now: now.addingTimeInterval(86_400))
        XCTAssertEqual(nextDay, [reminder])
        let wrongLimit = try await reopened.cachedUpcomingReminders(limit: 10, now: now)
        XCTAssertNil(wrongLimit)
        let expired = try await reopened.cachedUpcomingReminders(limit: 5, now: now.addingTimeInterval(7 * 86_400 + 1))
        XCTAssertNil(expired)
        try await reopened.invalidate()
        try await other.invalidate()
    }

    func testMixedReminderSnapshotDoesNotPersistOrKeepEarlierSubset() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = cacheNode("own")
        try await store.reconcileRoots([root])
        let own = cacheReminder(root.id)
        try await store.cacheUpcomingReminders([own], limit: 5)
        let valid = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertEqual(valid, [own])
        try await store.cacheUpcomingReminders([own, cacheReminder("foreign")], limit: 5)
        let mixed = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertNil(mixed)
    }

    func testInsightAggregateRequiresOwnRootsAndAllReachableReferences() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = cacheNode("own")
        let child = cacheNode("child", parent: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([child], parentId: root.id)
        let owned = makeInsights(root: root, item: child)
        try await store.cacheInsights(owned)
        let valid = try await store.cachedInsights()
        XCTAssertEqual(valid, owned)
        try await store.cacheInsights(makeInsights(root: root, item: cacheNode("neighbor", parent: "shared")))
        let unowned = try await store.cachedInsights()
        XCTAssertNil(unowned)
        try await store.cacheInsights(makeInsights(root: root, item: child, total: 200))
        let inconsistent = try await store.cachedInsights()
        XCTAssertNil(inconsistent)
        try await store.cacheInsights(owned)
        try await store.removeDeniedOrDeleted(root.id)
        let afterRevocation = try await store.cachedInsights()
        XCTAssertNil(afterRevocation)
    }

    func testInvalidationBarrierRejectsLateSnapshotAndNodeWriteInvalidatesFreshCache() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = cacheNode("own")
        try await store.reconcileRoots([root])
        let older = try await store.reserveRevision()
        let reminders = [cacheReminder(root.id)]
        try await store.invalidateInventoryExtras()
        try await store.cacheUpcomingReminders(reminders, limit: 5, revision: older)
        let late = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertNil(late)
        try await store.cacheUpcomingReminders(reminders, limit: 5)
        let fresh = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertEqual(fresh, reminders)
        try await store.reconcileRoots([root])
        let unchangedRefresh = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertEqual(unchangedRefresh, reminders)
        try await store.applyUpdated(cacheNode("own", title: "New title").node)
        let afterMutation = try await store.cachedUpcomingReminders(limit: 5)
        XCTAssertNil(afterMutation)
    }

    func testNodeDetailsAndPropertySearchAreInvalidatedTogether() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = cacheNode("own")
        let child = cacheNode("child", parent: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([child], parentId: root.id)
        let property = JSONValue.object(["value": .object(["type": .string("text"), "text": .string("keyword")])])
        let details = NodeDetails(node: child.node, path: [.init(id: root.id, title: root.title), .init(id: child.id, title: child.title)],
            images: [], properties: [property], reminders: [], history: [])
        try await store.saveDetails(details, expectedID: child.id)
        let previous = try await store.search("keyword")
        XCTAssertEqual(previous.data.map(\.id), [child.id])
        let older = try await store.reserveRevision()
        try await store.invalidateInventoryExtras(nodeID: child.id)
        let late = try await store.saveDetails(details, expectedID: child.id, revision: older)
        XCTAssertEqual(late, .stale)
        let cached = try await store.details(for: child.id)
        let result = try await store.search("keyword")
        XCTAssertNil(cached)
        XCTAssertTrue(result.data.isEmpty)
    }

    func testRecentSearchesAreAccountScopedDeduplicatedBoundedAndPurgeOnLogout() async throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        let first = try NodeStore(accountID: "owner", directory: folder)
        for number in 1...12 {
            _ = try await first.rememberSearchTerm("Termo " + String(number))
        }
        _ = try await first.rememberSearchTerm(" café ")
        let repeated = try await first.rememberSearchTerm("CAFE")
        XCTAssertEqual(repeated.first, "CAFE")
        XCTAssertEqual(repeated.count, 10)
        XCTAssertFalse(repeated.contains("café"))
        await first.closeKeepingCache()

        let other = try NodeStore(accountID: "other", directory: folder)
        let isolated = try await other.recentSearchTerms()
        XCTAssertTrue(isolated.isEmpty)
        let reopened = try NodeStore(accountID: "owner", directory: folder)
        let persisted = try await reopened.recentSearchTerms()
        XCTAssertEqual(persisted, repeated)
        let removed = try await reopened.removeSearchTerm("café")
        XCTAssertEqual(removed.count, 9)
        let cleared = try await reopened.clearSearchTerms()
        XCTAssertTrue(cleared.isEmpty)
        _ = try await reopened.rememberSearchTerm("private")
        try await reopened.invalidate()
        let fresh = try NodeStore(accountID: "owner", directory: folder)
        let afterLogout = try await fresh.recentSearchTerms()
        XCTAssertTrue(afterLogout.isEmpty)
        try await fresh.invalidate()
        try await other.invalidate()
    }

    func testOwnedNodeRebuildsCanonicalAncestryAndRejectsUnownedOrRevoked() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = cacheNode("root")
        let folder = cacheNode("folder", parent: root.id)
        let child = cacheNode("child", parent: folder.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([folder], parentId: root.id)
        try await store.reconcileChildren([child], parentId: folder.id)

        let known = try await store.ownedNode(child.id)
        XCTAssertEqual(known?.ancestors.map(\.id), [root.id, folder.id])
        try await store.reconcileChildren([cacheNode("foreign", parent: "shared")], parentId: "shared")
        let unowned = try await store.ownedNode("foreign")
        XCTAssertNil(unowned)
        try await store.removeDeniedOrDeleted(folder.id)
        let revoked = try await store.ownedNode(child.id)
        XCTAssertNil(revoked)
    }

    private func cacheNode(_ id: String, parent: String? = nil, title: String? = nil) -> NodeListItem {
        NodeListItem(node: .init(id: id, parentId: parent, title: title ?? id, description: nil,
            metadata: [:], childrenCount: 0, sortKey: id, createdAt: "2026-12-01", updatedAt: "2026-12-01"),
            thumbnailUrl: nil, ancestors: [])
    }

    private func cacheReminder(_ nodeID: String) -> NodeReminder {
        .init(id: "reminder-" + nodeID, nodeId: nodeID, nodeTitle: nodeID,
            scheduledAt: "2099-01-01T12:00:00Z", timezone: "UTC", kind: .confirm, repeatDays: [],
            status: .active, createdAt: "2026-12-01", updatedAt: "2026-12-01")
    }

    private func makeInsights(root: NodeListItem, item: NodeListItem, total: Int64 = 100) -> InventoryInsights {
        .init(today: "2026-12-29", value: .init(totalCents: total, pricedItems: 1,
            environments: [.init(environment: root, totalCents: 100, pricedItems: 1)]),
            deadlines: [.init(node: item, kind: .expiry, date: "2026-12-31")], outOfStock: [], damaged: [])
    }
}
