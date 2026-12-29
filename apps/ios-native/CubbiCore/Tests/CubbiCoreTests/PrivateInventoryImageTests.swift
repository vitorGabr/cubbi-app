import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class PrivateInventoryImageTests: XCTestCase {
    func testSignedRotationPreservesIdentityButTransformAndExpiryStayDistinct() throws {
        let original = try url(signature: "first")
        let rotated = try url(signature: "second")
        let transformed = try url(signature: "third", width: 320)
        XCTAssertEqual(
            PrivateInventoryImagePolicy.objectIdentity(original),
            PrivateInventoryImagePolicy.objectIdentity(rotated)
        )
        XCTAssertNotEqual(
            PrivateInventoryImagePolicy.objectIdentity(original),
            PrivateInventoryImagePolicy.objectIdentity(transformed)
        )

        let expires = try XCTUnwrap(InventoryCalendar.instant("2026-12-29T18:10:00Z"))
        XCTAssertEqual(PrivateInventoryImagePolicy.signatureExpiry(original), expires)
        let reference = PrivateInventoryImageReference.thumbnail(nodeID: "item", url: original, nodeRevision: "r1")
        let item = fixture("item", parent: "room", thumbnail: rotated)

        let allowed = try PrivateInventoryImagePolicy.authorization(
            scope: scope(), reference: reference, ownedNode: item, details: nil,
            allowUnprovenEphemeral: false, maxPixelSize: 160, now: try now()
        )
        XCTAssertEqual(allowed.url, rotated)
        XCTAssertEqual(allowed.expiresAt, expires)
        XCTAssertNotNil(allowed.cacheKey)
        XCTAssertThrowsError(try PrivateInventoryImagePolicy.authorization(
            scope: scope(), reference: reference, ownedNode: item, details: nil,
            allowUnprovenEphemeral: false, maxPixelSize: 160, now: expires
        )) { XCTAssertEqual($0 as? PrivateInventoryImageError, .expired) }
    }

    func testBackgroundMembershipIgnoresAdditionsAndSignatureRotation() throws {
        let old = fixture("item", parent: "room", thumbnail: try url(signature: "first"))
        let rotated = fixture("item", parent: "room", thumbnail: try url(signature: "second"))
        let added = fixture("new", parent: "room", thumbnail: nil)
        let replaced = fixture("item", parent: "room", thumbnail: try url(signature: "third", width: 320))
        let moved = fixture("item", parent: "other", thumbnail: try url(signature: "second"))
        let changes = PrivateInventoryImagePolicy.membershipChanges(
            before: [old], after: [rotated, added], authoritativeMembership: true
        )
        XCTAssertFalse(changes.changed)
        XCTAssertFalse(changes.removed)
        XCTAssertFalse(PrivateInventoryImagePolicy.membershipChanges(
            before: [], after: [added], authoritativeMembership: true
        ).changed)
        XCTAssertTrue(PrivateInventoryImagePolicy.membershipChanges(
            before: [old], after: [replaced], authoritativeMembership: true
        ).changed)
        XCTAssertTrue(PrivateInventoryImagePolicy.membershipChanges(
            before: [old], after: [moved], authoritativeMembership: true
        ).changed)
        XCTAssertTrue(PrivateInventoryImagePolicy.membershipChanges(
            before: [old], after: [added], authoritativeMembership: true
        ).removed)
        XCTAssertFalse(PrivateInventoryImagePolicy.membershipChanges(
            before: [old], after: [added], authoritativeMembership: false
        ).removed)
    }

    func testDetailSignatureRenewalDoesNotInvalidateButRemovalOrShorteningDoes() throws {
        let node = fixture("item", parent: "room", thumbnail: nil)
        func details(_ images: [NodeImage]) -> NodeDetails {
            NodeDetails(node: node.node, path: node.ancestors + [.init(id: node.id, title: node.title)],
                        images: images, properties: [], reminders: [], history: [])
        }
        func photo(_ signature: String, expiry: String, id: String = "photo") throws -> NodeImage {
            NodeImage(id: id, nodeId: node.id, mimeType: "image/jpeg", sizeBytes: 1200,
                      position: 0, url: try url(signature: signature).absoluteString,
                      urlExpiresAt: expiry, createdAt: "2026-12-29T18:01:00Z")
        }
        let original = try photo("first", expiry: "2026-12-29T18:08:00Z")
        let renewed = try photo("second", expiry: "2026-12-29T18:09:00Z")
        let shortened = try photo("third", expiry: "2026-12-29T18:06:00Z")
        let added = try photo("fourth", expiry: "2026-12-29T18:09:00Z", id: "second-photo")
        XCTAssertFalse(PrivateInventoryImagePolicy.detailsChanged(before: details([original]), after: details([renewed, added])))
        XCTAssertTrue(PrivateInventoryImagePolicy.detailsChanged(before: details([original]), after: details([shortened])))
        XCTAssertTrue(PrivateInventoryImagePolicy.detailsChanged(before: details([original]), after: details([])))
    }

    func testUnprovenSignedURLIsNeverCacheableAndKnownRevocationFailsClosed() throws {
        let imageURL = try url(signature: "fixture")
        let reference = PrivateInventoryImageReference.thumbnail(nodeID: "shared", url: imageURL, nodeRevision: "r1")
        let ephemeral = try PrivateInventoryImagePolicy.authorization(
            scope: scope(), reference: reference, ownedNode: nil, details: nil,
            allowUnprovenEphemeral: true, maxPixelSize: 160, now: try now()
        )
        XCTAssertNil(ephemeral.cacheKey)
        XCTAssertThrowsError(try PrivateInventoryImagePolicy.authorization(
            scope: scope(), reference: reference, ownedNode: nil, details: nil,
            allowUnprovenEphemeral: false, maxPixelSize: 160, now: try now()
        )) { XCTAssertEqual($0 as? PrivateInventoryImageError, .inaccessible) }
    }

    func testDetailRequiresCurrentImageIDAndServerExpiry() throws {
        let imageURL = try url(signature: "fixture")
        let node = fixture("item", parent: "room", thumbnail: imageURL)
        let photo = NodeImage(
            id: "photo", nodeId: node.id, mimeType: "image/jpeg", sizeBytes: 1200,
            position: 0, url: imageURL.absoluteString, urlExpiresAt: "2026-12-29T18:08:00Z",
            createdAt: "2026-12-29T18:01:00Z"
        )
        let reference = PrivateInventoryImageReference.photo(
            nodeID: node.id, imageID: photo.id, url: imageURL,
            expiresAt: photo.urlExpiresAt, createdAt: photo.createdAt
        )
        let details = NodeDetails(
            node: node.node, path: node.ancestors + [NodePathItem(id: node.id, title: node.title)],
            images: [photo], properties: [], reminders: [], history: []
        )
        let allowed = try PrivateInventoryImagePolicy.authorization(
            scope: scope(), reference: reference, ownedNode: node, details: details,
            allowUnprovenEphemeral: false, maxPixelSize: 1000, now: try now()
        )
        XCTAssertNotNil(allowed.cacheKey)
        XCTAssertEqual(allowed.expiresAt, InventoryCalendar.instant(photo.urlExpiresAt))

        XCTAssertThrowsError(try PrivateInventoryImagePolicy.authorization(
            scope: scope(), reference: reference, ownedNode: node, details: nil,
            allowUnprovenEphemeral: true, maxPixelSize: 1000, now: try now()
        )) { XCTAssertEqual($0 as? PrivateInventoryImageError, .staleReference) }
    }

    func testBoundedCacheSeparatesScopeAndPixelSizeAndEvictsLeastRecentlyUsed() {
        let own = scope()
        let a = key("a", scope: own, size: 160)
        let b = key("b", scope: own, size: 160)
        let c = key("c", scope: own, size: 160)
        let largeA = key("a", scope: own, size: 1000)
        let switched = key("a", scope: .init(accountID: "owner", generation: 2), size: 160)
        let other = key("a", scope: .init(accountID: "other", generation: 1), size: 160)
        var cache = BoundedPrivateImageMemory<String>(scope: own, maximumBytes: 12, maximumEntries: 3)

        XCTAssertTrue(cache.insert("a", for: a, cost: 4))
        XCTAssertTrue(cache.insert("b", for: b, cost: 4))
        XCTAssertEqual(cache.value(for: a), "a")
        XCTAssertTrue(cache.insert("c", for: c, cost: 5))
        XCTAssertNil(cache.value(for: b))
        XCTAssertEqual(cache.value(for: a), "a")
        XCTAssertNil(cache.value(for: largeA))
        XCTAssertNil(cache.value(for: switched))
        XCTAssertFalse(cache.insert("other", for: other, cost: 1))
        XCTAssertFalse(cache.insert("oversized", for: largeA, cost: 13))
        XCTAssertLessThanOrEqual(cache.totalBytes, 12)
        cache.remove(nodeID: a.nodeID)
        XCTAssertNil(cache.value(for: a))
        cache.invalidate()
        XCTAssertFalse(cache.insert("late", for: c, cost: 1))
        XCTAssertEqual(cache.totalBytes, 0)
    }

    func testRepositoryDenialInvalidatesOldAndNewProofsForRevokedNode() async throws {
        let imageURL = try url(signature: "fixture")
        let root = fixture("room", parent: nil, thumbnail: nil)
        let item = fixture("item", parent: root.id, thumbnail: imageURL)
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([root])
        try await store.reconcileChildren([item], parentId: root.id)
        let transport = ImagePolicyHTTP([HTTPResponse(data: Data(), statusCode: 403)])
        let api = try await makeAPI(transport: transport)
        let generation = await api.sessionGeneration
        let repository = NodeRepository(store: store, remote: NodeRemote(api: api, expectedGeneration: generation))
        let scope = PrivateInventoryImageScope(accountID: "owner", generation: generation)
        let authority = PrivateInventoryImageAuthority(scope: scope, api: api, repository: repository)
        let reference = PrivateInventoryImageReference.thumbnail(nodeID: item.id, url: imageURL, nodeRevision: "r1")

        let originalEpoch = try await repository.currentImageEpoch()
        let before = try await authority.authorize(reference, epoch: originalEpoch, maxPixelSize: 160, now: try now())
        XCTAssertNotNil(before.cacheKey)

        do { _ = try await repository.refreshChildren(of: root.id) }
        catch let error as APIError { XCTAssertEqual(error.statusCode, 403) }

        let revokedEpoch = try await repository.currentImageEpoch()
        XCTAssertGreaterThan(revokedEpoch.revocations, originalEpoch.revocations)
        for epoch in [originalEpoch, revokedEpoch] {
            do {
                _ = try await authority.authorize(reference, epoch: epoch, maxPixelSize: 160, now: try now())
                XCTFail("The revoked node must never obtain cache authority")
            } catch let error as PrivateInventoryImageError {
                XCTAssertEqual(error, .inaccessible)
            }
        }
    }

    func testLogoutInvalidatesImageAuthorityBeforeCacheLookup() async throws {
        let imageURL = try url(signature: "fixture")
        let root = fixture("room", parent: nil, thumbnail: imageURL)
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([root])
        let api = try await makeAPI(transport: ImagePolicyHTTP([]))
        let generation = await api.sessionGeneration
        let repository = NodeRepository(store: store, remote: NodeRemote(api: api, expectedGeneration: generation))
        let authority = PrivateInventoryImageAuthority(
            scope: .init(accountID: "owner", generation: generation), api: api, repository: repository
        )
        let reference = PrivateInventoryImageReference.thumbnail(nodeID: root.id, url: imageURL, nodeRevision: "r1")
        let epoch = try await repository.currentImageEpoch()
        let before = try await authority.authorize(reference, epoch: epoch, maxPixelSize: 160, now: try now())
        XCTAssertNotNil(before.cacheKey)

        _ = try await api.clearSession()
        do {
            _ = try await authority.authorize(reference, epoch: epoch, maxPixelSize: 160, now: try now())
            XCTFail("Expired or changed session must not authorize a cached image")
        } catch let error as APIError {
            XCTAssertEqual(error.statusCode, 401)
        }
    }

    private func scope() -> PrivateInventoryImageScope {
        .init(accountID: "owner", generation: 1)
    }

    private func key(_ id: String, scope: PrivateInventoryImageScope, size: Int) -> PrivateInventoryImageKey {
        .init(scope: scope, nodeID: id, objectIdentity: "object", contentRevision: "r1", maxPixelSize: size)
    }

    private func url(signature: String, width: Int = 160) throws -> URL {
        try XCTUnwrap(URL(string: "https://objects.example/nodes/photo?width=\(width)&X-Amz-Date=20261229T180000Z&X-Amz-Expires=600&X-Amz-Signature=\(signature)"))
    }

    private func now() throws -> Date {
        try XCTUnwrap(InventoryCalendar.instant("2026-12-29T18:05:00Z"))
    }

    private func fixture(_ id: String, parent: String?, thumbnail: URL?) -> NodeListItem {
        NodeListItem(
            node: Node(id: id, parentId: parent, title: id, description: nil, metadata: [:],
                       childrenCount: 0, sortKey: "a", createdAt: "r0", updatedAt: "r1"),
            thumbnailUrl: thumbnail?.absoluteString,
            ancestors: parent.map { [.init(id: $0, title: $0)] } ?? []
        )
    }

    private func makeAPI(transport: ImagePolicyHTTP) async throws -> APIClient {
        let session = AuthSession(
            user: AuthUser(id: "owner", name: "Fixture", email: "fixture@example.invalid", emailVerified: true,
                           createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z"),
            session: AuthSessionDetails(id: "session", userId: "owner", expiresAt: "2099-12-31T00:00:00Z",
                                        token: "fixture", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z")
        )
        let store = ImagePolicySessionStore(StoredAuthState(
            session: session, cookies: [SessionCookie(name: "better-auth.session_token", value: fixtureSignedSessionCookie(session.session.token))],
            origin: "https://fixture.example"
        ))
        let api = APIClient(config: APIConfiguration(baseURL: try XCTUnwrap(URL(string: "https://fixture.example"))),
                            transport: transport, sessionStore: store)
        _ = try await api.restoreStoredSession()
        return api
    }
}

private actor ImagePolicyHTTP: HTTPTransport {
    private var responses: [HTTPResponse]

    init(_ responses: [HTTPResponse]) { self.responses = responses }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        guard !responses.isEmpty else { throw URLError(.badServerResponse) }
        return responses.removeFirst()
    }
}

private final class ImagePolicySessionStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?

    init(_ state: StoredAuthState) { self.state = state }
    func load() throws -> StoredAuthState? { lock.withLock { state } }
    func save(_ state: StoredAuthState) throws { lock.withLock { self.state = state } }
    func clear() throws { lock.withLock { state = nil } }
}
