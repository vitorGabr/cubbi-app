import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class SharedEditingContractTests: XCTestCase {
    func testViewerCannotModifyOrCreateThroughSharedToken() async throws {
        let transport = SharedEditTransport(snapshot(role: "viewer", detail: objectDetail))
        let (service, _) = try await authenticated(transport)
        let access = try await service.sharedNodeAccess(shareId: "home", nodeId: "object")
        XCTAssertFalse(access.canEdit)
        XCTAssertFalse(access.canModify)
        do {
            _ = try await service.updateSharedNode(access, title: "Alterado", description: nil)
            XCTFail("Viewer must not modify")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .forbidden) }
        do {
            _ = try await service.createSharedChild(parent: access, title: "Outra chave", description: nil)
            XCTFail("Viewer must not add")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .forbidden) }
        let requests = await transport.requests
        XCTAssertTrue(requests.allSatisfy { $0.httpMethod == "GET" })
    }

    func testEditorGrantedRootCannotModifyButCanAddChild() async throws {
        let scope = snapshot(role: "editor", detail: roomDetail)
        let response = node("new", parent: "visible", title: "Novo")
        let newDetail = detail(node: response, path: path(["root", "visible", "new"]))
        let transport = SharedEditTransport(scope + scope + [response] + scope + snapshot(role: "editor", detail: newDetail))
        let (service, _) = try await authenticated(transport)
        let root = try await service.sharedNodeAccess(shareId: "home", nodeId: "visible")
        XCTAssertTrue(root.canEdit)
        XCTAssertTrue(root.isGrantedRoot)
        XCTAssertFalse(root.canModify)
        XCTAssertFalse(root.canDelete)
        do {
            _ = try await service.updateSharedNode(root, title: "Privado", description: nil)
            XCTFail("Editor cannot modify granted root")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .forbidden) }
        let created = try await service.createSharedChild(parent: root, title: "Novo", description: nil)
        XCTAssertEqual(created.details.node.id, "new")
        let requests = await transport.requests
        let posts = requests.filter { $0.httpMethod == "POST" }
        XCTAssertEqual(posts.count, 1)
        let body = try XCTUnwrap(JSONSerialization.jsonObject(with: XCTUnwrap(posts.first?.httpBody)) as? [String: Any])
        XCTAssertEqual(body["parentId"] as? String, "visible")
    }

    func testEditorDescendantUpdateRechecksRoleAfterAcceptedWrite() async throws {
        let editor = snapshot(role: "editor", detail: objectDetail)
        let updated = node("object", parent: "visible", title: "Alterado")
        let after = detail(node: updated, path: path(["root", "visible", "object"]))
        let transport = SharedEditTransport(editor + editor + [updated] + snapshot(role: "viewer", detail: after))
        let (service, _) = try await authenticated(transport)
        let token = try await service.sharedNodeAccess(shareId: "home", nodeId: "object")
        XCTAssertTrue(token.canModify)
        XCTAssertTrue(token.canDelete)
        do {
            _ = try await service.updateSharedNode(token, title: "Alterado", description: nil)
            XCTFail("Accepted update must not expose result after downgrade")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .reconciliationRequired) }
        let requests = await transport.requests
        XCTAssertEqual(requests.filter { $0.httpMethod == "PATCH" }.count, 1)
    }

    func testScopedServicesRejectDifferentNodeBeforeNetwork() async throws {
        let transport = SharedEditTransport(snapshot(role: "editor", detail: objectDetail))
        let (service, _) = try await authenticated(transport)
        let token = try await service.sharedNodeAccess(shareId: "home", nodeId: "object")
        let before = await transport.requests.count
        do {
            _ = try await service.sharedMedia(for: token).listImages(nodeID: "outside")
            XCTFail("Bound media cannot read another node")
        } catch let error as MediaFailure { XCTAssertEqual(error, .sessionChanged) }
        do {
            _ = try await service.sharedExtras(for: token).properties(nodeID: "outside")
            XCTFail("Bound extras cannot read another node")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 403) }
        do {
            _ = try await service.sharedLoans(for: token).activeLoan(nodeId: "outside")
            XCTFail("Bound loan service cannot read another node")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 403) }
        let after = await transport.requests.count
        XCTAssertEqual(after, before)
    }

    func testMoveAcrossRoomGrantsNeverSendsPatch() async throws {
        let initial = snapshot(role: "editor", detail: objectDetail)
        let destination = detail(node: node("second", parent: "root", title: "Outro"), path: path(["root", "second"]))
        let transport = SharedEditTransport(initial + initial + snapshot(role: "editor", detail: destination))
        let (service, _) = try await authenticated(transport)
        let token = try await service.sharedNodeAccess(shareId: "home", nodeId: "object")
        XCTAssertEqual(token.moveRootID, "visible")
        do {
            _ = try await service.moveSharedNode(token, to: "second")
            XCTFail("Cross-room moves are not available in this scoped flow")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .forbidden) }
        let requests = await transport.requests
        XCTAssertTrue(requests.allSatisfy { $0.httpMethod == "GET" })
    }

    private func authenticated(_ transport: SharedEditTransport) async throws -> (SharingService, APIClient) {
        let date = "2026-12-01T00:00:00Z"
        let user = AuthUser(id: "member-user", name: "Member", email: "member@example.invalid", emailVerified: true, createdAt: date, updatedAt: date)
        let info = AuthSessionDetails(id: "fixture", userId: "member-user", expiresAt: "2099-01-01T00:00:00Z", token: "fixture-token", createdAt: date, updatedAt: date)
        let saved = StoredAuthState(session: .init(user: user, session: info), cookies: [.init(name: "better-auth.session_token", value: fixtureSignedSessionCookie(info.token))], origin: "https://fixture.invalid")
        let api = APIClient(config: .init(baseURL: try XCTUnwrap(URL(string: "https://fixture.invalid"))), transport: transport, sessionStore: SharedEditStore(saved))
        _ = try await AuthService(api: api).restoreSession()
        return (SharingService(api: api, generation: await api.sessionGeneration), api)
    }

    private func snapshot(role: String, detail: String) -> [String] {
        let share = """
        {"id":"home","kind":"home","nodeId":"root","title":"Casa","metadata":{},"role":"\(role)","owner":{"userId":"owner","name":"Owner","email":"owner@example.invalid","image":null},"members":[{"id":"member","userId":"member-user","name":"Member","email":"member@example.invalid","image":null,"role":"\(role)","nodeIds":["visible","second"],"joinedAt":"2026-12-01T00:00:00Z"}],"roomsCount":2,"itemsCount":1,"createdAt":"2026-12-01T00:00:00Z"}
        """
        let rooms = """
        [{"nodeId":"visible","title":"Sala","metadata":{},"itemsCount":1,"shared":true,"memberIds":["member"],"updatedAt":"2026-12-01T00:00:00Z"},{"nodeId":"second","title":"Outro","metadata":{},"itemsCount":0,"shared":true,"memberIds":["member"],"updatedAt":"2026-12-01T00:00:00Z"}]
        """
        return [share, rooms, share, detail, share, rooms, share]
    }

    private func node(_ id: String, parent: String, title: String) -> String {
        """
        {"id":"\(id)","parentId":"\(parent)","title":"\(title)","description":null,"metadata":{},"childrenCount":0,"sortKey":"a","createdAt":"2026-12-01T00:00:00Z","updatedAt":"2026-12-01T00:00:00Z"}
        """
    }
    private func path(_ ids: [String]) -> String {
        "[" + ids.map { "{\"id\":\"\($0)\",\"title\":\"\($0)\"}" }.joined(separator: ",") + "]"
    }
    private func detail(node: String, path: String) -> String {
        """
        {"node":\(node),"path":\(path),"images":[],"properties":[],"reminders":[],"history":[]}
        """
    }
    private var roomDetail: String { detail(node: node("visible", parent: "root", title: "Sala"), path: path(["root", "visible"])) }
    private var objectDetail: String { detail(node: node("object", parent: "visible", title: "Chave"), path: path(["root", "visible", "object"])) }
}

private actor SharedEditTransport: HTTPTransport {
    private var responses: [String]
    var requests: [URLRequest] = []
    init(_ responses: [String]) { self.responses = responses }
    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw SharingLoanError.invalidResponse }
        return .init(data: Data(responses.removeFirst().utf8), statusCode: 200)
    }
}

private final class SharedEditStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?
    init(_ state: StoredAuthState) { self.state = state }
    func load() throws -> StoredAuthState? { lock.withLock { state } }
    func save(_ state: StoredAuthState) throws { lock.withLock { self.state = state } }
    func clear() throws { lock.withLock { state = nil } }
}
