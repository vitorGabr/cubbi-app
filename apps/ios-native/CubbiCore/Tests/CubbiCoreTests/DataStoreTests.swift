import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class DataStoreTests: XCTestCase {
    func testFlattenedNodeListDecodingAndArbitraryMetadata() throws {
        let json = Data(#"{"id":"a","parentId":null,"title":"Sala","description":null,"metadata":{"icon":"sala","custom":{"number":9,"flag":true}},"childrenCount":2,"sortKey":"a","createdAt":"2026-12-01","updatedAt":"2026-12-02","thumbnailUrl":null,"ancestors":[]}"#.utf8)
        let item = try JSONDecoder().decode(NodeListItem.self, from: json)
        XCTAssertEqual(item.id, "a")
        XCTAssertEqual(item.node.metadata["custom"]?["number"], .integer(9))
        let encoded = try JSONEncoder().encode(item)
        let decoded = try JSONDecoder().decode(NodeListItem.self, from: encoded)
        XCTAssertEqual(decoded, item)
        let object = try XCTUnwrap(JSONSerialization.jsonObject(with: encoded) as? [String: Any])
        XCTAssertNil(object["node"])
        XCTAssertEqual(object["title"] as? String, "Sala")
    }

    func testWireInputsDistinguishRequiredNullFromOmittedValues() throws {
        let create = try encodedObject(CreateNodeInput(parentId: nil, title: "Sala"))
        XCTAssertTrue(create["parentId"] is NSNull)
        XCTAssertNil(create["description"])
        let update = try encodedObject(UpdateNodeInput(title: "Quarto"))
        XCTAssertNil(update["description"])
        let clear = try encodedObject(UpdateNodeInput(clearDescription: true))
        XCTAssertTrue(clear["description"] is NSNull)
        let move = try encodedObject(MoveNodeInput(parentId: nil, placeFirst: true))
        XCTAssertTrue(move["parentId"] is NSNull)
        XCTAssertTrue(move["afterId"] is NSNull)
    }

    func testRankedScopedSubstringSearchAndPagination() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("room", title: "Café")
        let title = fixture("title", parentId: "room", title: "Cafeteira", updatedAt: "2026-12-01")
        let description = fixture("description", parentId: "room", title: "Caneca", description: "Café", updatedAt: "2026-12-02")
        let property = fixture("property", parentId: "room", title: "Garrafa", updatedAt: "2026-12-03")
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([title, description, property], parentId: "room")
        try await store.saveDetails(detail(property, root: root, property: "Café"), expectedID: property.id)
        let results = try await store.search("CAFÉ", rootId: root.id, limit: 2)
        XCTAssertEqual(results.data.map(\.id), ["title", "description"])
        XCTAssertEqual(results.meta.total, 3)
        XCTAssertEqual(results.source, "device")
        let secondPage = try await store.search("afe", rootId: root.id, limit: 2, offset: 2)
        XCTAssertEqual(secondPage.data.map(\.id), ["property"])
        let short = try await store.search("fé", rootId: root.id)
        XCTAssertEqual(short.data.map(\.id), ["title", "description", "property"])
        let whole = try await store.search("café")
        XCTAssertTrue(whole.data.contains { $0.id == "room" })
        let noResults = try await store.search("absent")
        XCTAssertTrue(noResults.data.isEmpty)
    }

    func testInvalidResponseDoesNotReplaceAuthoritativeScope() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("root")
        let child = fixture("child", parentId: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([child], parentId: root.id)
        do {
            try await store.reconcileChildren([fixture("wrong", parentId: "elsewhere")], parentId: root.id)
            XCTFail("Invalid parent was accepted")
        } catch NodeStoreError.invalidScope {}
        let children = try await store.children(of: root.id)
        XCTAssertEqual(children.map(\.id), [child.id])
        let scope = try await store.scopeStatus(parentId: root.id)
        XCTAssertEqual(scope?.isComplete, true)
        try await store.reconcileChildren([], parentId: root.id)
        let missing = try await store.search("child")
        XCTAssertEqual(missing.meta.total, 0)
    }

    func testUnknownShareAndRemovedRootNeverEnterSearch() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("own", title: "Casa")
        let privateNode = fixture("own-child", parentId: root.id, title: "Documento pessoal")
        let shared = fixture("shared-child", parentId: "shared", title: "Documento compartilhado")
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([privateNode], parentId: root.id)
        try await store.reconcileChildren([shared], parentId: "shared")
        try await store.reconcileRecent([privateNode, shared], limit: 100)
        try await store.saveDetails(detail(shared, root: fixture("shared")), expectedID: shared.id)
        let cachedRecents = try await store.recent(limit: 100)
        XCTAssertEqual(cachedRecents.map(\.id), [privateNode.id])
        let sharedDetails = try await store.details(for: shared.id)
        XCTAssertNil(sharedDetails)
        let scoped = try await store.search("documento")
        XCTAssertEqual(scoped.data.map(\.id), [privateNode.id])
        try await store.reconcileRoots([])
        let after = try await store.search("documento")
        XCTAssertTrue(after.data.isEmpty)
    }

    func testMoveAndDeniedSubtreeReconciliation() async throws {
        let store = try NodeStore(accountID: "owner")
        let first = fixture("first")
        let second = fixture("second")
        let child = fixture("child", parentId: first.id)
        let grandchild = fixture("grandchild", parentId: child.id, title: "Chaves")
        try await store.reconcileRoots([first, second])
        try await store.reconcileChildren([child], parentId: first.id)
        try await store.reconcileChildren([grandchild], parentId: child.id)
        let moved = fixture("child", parentId: second.id, updatedAt: "2026-12-04")
        try await store.applyMoved(moved.node)
        let old = try await store.children(of: first.id)
        XCTAssertTrue(old.isEmpty)
        let new = try await store.children(of: second.id)
        XCTAssertEqual(new.map(\.id), [child.id])
        let searched = try await store.search("chaves", rootId: second.id)
        XCTAssertEqual(searched.data.map(\.id), [grandchild.id])
        XCTAssertEqual(searched.data.first?.ancestors.map(\.id), [second.id, child.id])
        try await store.removeDeniedOrDeleted(child.id)
        let denied = try await store.search("chaves")
        XCTAssertTrue(denied.data.isEmpty)
    }

    func testOutOfOrderDetailsAndRecentResponsesKeepNewerNode() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("root")
        let old = fixture("item", parentId: root.id, title: "Antigo", updatedAt: "2026-12-01")
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([old], parentId: root.id)
        let oldRevision = try await store.reserveRevision()
        let newRevision = try await store.reserveRevision()
        let latest = fixture("item", parentId: root.id, title: "Novo", updatedAt: "2026-12-02")
        try await store.saveDetails(detail(latest, root: root), expectedID: latest.id, revision: newRevision)
        try await store.reconcileRecent([old], limit: 100, revision: oldRevision)
        let result = try await store.saveDetails(detail(old, root: root), expectedID: old.id, revision: oldRevision)
        XCTAssertEqual(result, .stale)
        let fetched = try await store.details(for: latest.id)
        XCTAssertEqual(fetched?.node.title, "Novo")
        let recent = try await store.recent(limit: 100)
        XCTAssertEqual(recent.first?.title, "Novo")
    }

    func testEmptyImagesClearThumbnailAndSameParentMoveKeepsOrderUntilRefresh() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("root")
        let first = fixture("first", parentId: root.id)
        let withThumbnail = NodeListItem(node: first.node, thumbnailUrl: "https://example.com/old", ancestors: [.init(id: root.id, title: root.title)])
        let second = fixture("second", parentId: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([withThumbnail, second], parentId: root.id)
        try await store.saveDetails(detail(first, root: root), expectedID: first.id)
        let noThumbnail = try await store.children(of: root.id)
        XCTAssertNil(noThumbnail.first?.thumbnailUrl)
        try await store.applyMoved(fixture("first", parentId: root.id, updatedAt: "2026-12-02").node)
        let afterMove = try await store.children(of: root.id)
        XCTAssertEqual(afterMove.map(\.id), ["first", "second"])
        let scope = try await store.scopeStatus(parentId: root.id)
        XCTAssertEqual(scope?.isComplete, false)
        try await store.reconcileChildren([second, fixture("first", parentId: root.id, updatedAt: "2026-12-02")], parentId: root.id)
        let refreshed = try await store.children(of: root.id)
        XCTAssertEqual(refreshed.map(\.id), ["second", "first"])
    }

    func testDiskIsolationPersistenceAndExplicitPurge() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let first = try NodeStore(accountID: "../a", directory: directory)
        try await first.reconcileRoots([fixture("first")])
        await first.closeKeepingCache()
        let second = try NodeStore(accountID: "../b", directory: directory)
        let empty = try await second.roots()
        XCTAssertTrue(empty.isEmpty)
        try await second.reconcileRoots([fixture("second")])
        let reopened = try NodeStore(accountID: "../a", directory: directory)
        let persisted = try await reopened.roots()
        XCTAssertEqual(persisted.map(\.id), ["first"])
        try await reopened.invalidate()
        let purged = try NodeStore(accountID: "../a", directory: directory)
        let afterPurge = try await purged.roots()
        XCTAssertTrue(afterPurge.isEmpty)
        let other = try await second.roots()
        XCTAssertEqual(other.map(\.id), ["second"])
        try await purged.invalidate()
        try await second.invalidate()
    }

    func testRepositoryRejectsCacheAccessAfterAccountChanges() async throws {
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([fixture("secret")])
        let remote = DataRemoteFixture(accountID: "owner")
        let repository = NodeRepository(store: store, remote: remote)
        let visible = try await repository.localRoots()
        XCTAssertEqual(visible.map(\.id), ["secret"])
        await remote.changeAccount("another")
        do {
            _ = try await repository.localRoots()
            XCTFail("Another account could read the prior cache")
        } catch NodeRepositoryError.accountChanged {}
        try await repository.invalidate()
    }

    func testLateRefreshCannotRestoreInvalidatedAccountCache() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let store = try NodeStore(accountID: "owner", directory: directory)
        let remote = DataRemoteFixture(accountID: "owner")
        let repository = NodeRepository(store: store, remote: remote)
        let request = Task { try await repository.refreshRoots() }
        await remote.waitUntilRootsStarted()
        try await repository.invalidate()
        await remote.completeRoots([fixture("late")])
        do {
            _ = try await request.value
            XCTFail("Late response should have been discarded")
        } catch NodeRepositoryError.closed {}
        let next = try NodeStore(accountID: "owner", directory: directory)
        let result = try await next.roots()
        XCTAssertTrue(result.isEmpty)
        try await next.invalidate()
    }

    func testDeniedChildrenInvalidatesConcurrentDetailResponse() async throws {
        let store = try NodeStore(accountID: "owner")
        let root = fixture("room")
        let item = fixture("node", parentId: root.id)
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([item], parentId: root.id)
        let remote = DataRemoteFixture(accountID: "owner", denyChildren: true)
        let repository = NodeRepository(store: store, remote: remote)
        let request = Task { try await repository.refreshDetails(for: item.id) }
        await remote.waitUntilDetailsStarted()
        do {
            _ = try await repository.refreshChildren(of: root.id)
            XCTFail("Denied children did not fail")
        } catch let error as APIError {
            XCTAssertEqual(error.statusCode, 403)
        }
        await remote.completeDetails(detail(item, root: root))
        do {
            _ = try await request.value
            XCTFail("A concurrent response exposed revoked content")
        } catch NodeRepositoryError.superseded {}
        let result = try await repository.localDetails(for: item.id)
        XCTAssertNil(result)
    }

    private func encodedObject(_ value: some Encodable) throws -> [String: Any] {
        try XCTUnwrap(JSONSerialization.jsonObject(with: JSONEncoder().encode(value)) as? [String: Any])
    }
}

private func fixture(_ id: String, parentId: String? = nil, title: String? = nil, description: String? = nil, updatedAt: String = "2026-12-01") -> NodeListItem {
    NodeListItem(
        node: Node(id: id, parentId: parentId, title: title ?? id, description: description, metadata: [:], childrenCount: 0, sortKey: id, createdAt: "2026-12-01", updatedAt: updatedAt),
        thumbnailUrl: nil,
        ancestors: []
    )
}

private func detail(_ item: NodeListItem, root: NodeListItem, property: String? = nil) -> NodeDetails {
    NodeDetails(
        node: item.node,
        path: [.init(id: root.id, title: root.title), .init(id: item.id, title: item.title)],
        images: [],
        properties: property.map { [.object(["value": .object(["type": .string("text"), "text": .string($0)])])] } ?? [],
        reminders: [],
        history: []
    )
}

private actor DataRemoteFixture: NodeRemoteService {
    private var accountID: String
    private var rootContinuation: CheckedContinuation<[NodeListItem], any Error>?
    private var detailContinuation: CheckedContinuation<NodeDetails, any Error>?
    private var detailWaiters: [CheckedContinuation<Void, Never>] = []
    private let denyChildren: Bool
    private var waiters: [CheckedContinuation<Void, Never>] = []

    init(accountID: String, denyChildren: Bool = false) {
        self.accountID = accountID
        self.denyChildren = denyChildren
    }

    func changeAccount(_ accountID: String) { self.accountID = accountID }

    func validateAccount(_ accountID: String) throws {
        guard self.accountID == accountID else { throw NodeRepositoryError.accountChanged }
    }

    func roots() async throws -> [NodeListItem] {
        try await withCheckedThrowingContinuation { continuation in
            rootContinuation = continuation
            let pending = waiters
            waiters.removeAll()
            pending.forEach { $0.resume() }
        }
    }

    func waitUntilRootsStarted() async {
        if rootContinuation != nil { return }
        await withCheckedContinuation { waiters.append($0) }
    }

    func completeRoots(_ items: [NodeListItem]) {
        rootContinuation?.resume(returning: items)
        rootContinuation = nil
    }

    func children(of parentId: String) throws -> [NodeListItem] {
        if denyChildren { throw APIError(statusCode: 403, message: "Denied") }
        throw NodeRepositoryError.invalidResponse
    }

    func recent(limit: Int) throws -> [NodeListItem] { throw NodeRepositoryError.invalidResponse }

    func details(for id: String) async throws -> NodeDetails {
        try await withCheckedThrowingContinuation { continuation in
            detailContinuation = continuation
            let pending = detailWaiters
            detailWaiters.removeAll()
            pending.forEach { $0.resume() }
        }
    }

    func waitUntilDetailsStarted() async {
        if detailContinuation != nil { return }
        await withCheckedContinuation { detailWaiters.append($0) }
    }

    func completeDetails(_ details: NodeDetails) {
        detailContinuation?.resume(returning: details)
        detailContinuation = nil
    }
    func search(_ query: String, rootId: String?, limit: Int, offset: Int) throws -> NodeSearchResult { throw NodeRepositoryError.invalidResponse }
    func create(_ input: CreateNodeInput) throws -> Node { throw NodeRepositoryError.invalidResponse }
    func update(id: String, input: UpdateNodeInput) throws -> Node { throw NodeRepositoryError.invalidResponse }
    func move(id: String, input: MoveNodeInput) throws -> Node { throw NodeRepositoryError.invalidResponse }
    func delete(id: String) throws { throw NodeRepositoryError.invalidResponse }
}
