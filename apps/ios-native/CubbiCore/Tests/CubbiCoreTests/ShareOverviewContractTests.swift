import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class ShareOverviewContractTests: XCTestCase {
    func testHouseSummaryDeduplicatesActiveLoansAndExcludesUnauthorizedRoom() throws {
        let share = try decode(Share.self, shareJSON)
        let rooms = try decode([ShareRoom].self, roomsJSON)
        let list = """
        {"lent":[\(loan("a", node: "object", room: "visible", status: "out")),\(loan("hidden", node: "secret", room: "private", status: "out")),\(loan("returned", node: "done", room: "visible", status: "returned"))],"borrowed":[\(loan("a", node: "object", room: "visible", status: "out")),\(loan("late", node: "late-node", room: "visible", status: "overdue"))]}
        """
        let summary = HouseLoanSummary.calculate(try decode(LoanList.self, list), share: share, rooms: rooms, userID: "viewer")
        XCTAssertEqual(summary.out, 2)
        XCTAssertEqual(summary.overdue, 1)
    }

    func testLatestOpenRequestIgnoresNewerFoundRequest() throws {
        let values = try decode([ShareRequest].self, """
        [\(request("old", status: "open", date: "2026-12-01T00:00:00Z")),\(request("latest", status: "open", date: "2026-12-02T00:00:00Z")),\(request("found", status: "found", date: "2026-12-03T00:00:00Z"))]
        """)
        XCTAssertEqual(ShareOverview.latestOpenRequest(values)?.id, "latest")
        XCTAssertNil(ShareOverview.latestOpenRequest(values.filter { $0.status == .found }))
    }

    func testActivityLimitsFollowOriginalPreviewAndFullContract() {
        XCTAssertEqual(ShareOverview.activityPreviewLimit, 3)
        XCTAssertEqual(ShareOverview.activityMaximum, 50)
        XCTAssertEqual(ShareOverview.nextActivityLimit(after: 20), 40)
        XCTAssertEqual(ShareOverview.nextActivityLimit(after: 40), 50)
        XCTAssertNil(ShareOverview.nextActivityLimit(after: 50))
    }

    func testHouseSummaryDiscardedIfGrantChangesDuringLoanFetch() async throws {
        let revoked = shareJSON.replacingOccurrences(of: #""nodeIds":["visible"]"#, with: #""nodeIds":[]"#)
        let transport = OverviewTransport([shareJSON, roomsJSON, shareJSON, loansJSON, revoked, roomsJSON, revoked])
        let api = try await authenticated(transport)
        let service = SharingService(api: api, generation: await api.sessionGeneration)
        do {
            _ = try await service.houseLoanSummary(shareId: "home")
            XCTFail("Permission changed before summary could be shown")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .forbidden) }
    }

    func testOpenOwnLoanRequiresFreshOwnedRootProof() async throws {
        let roots = "[\(nodeList("root", parent: nil, ancestors: []))]"
        let transport = OverviewTransport([loansJSON, detailJSON, roots])
        let api = try await authenticated(transport)
        let result = try await LoansService(api: api, generation: await api.sessionGeneration).navigationTarget(loanID: "loan")
        XCTAssertEqual(result, .personal(nodeID: "object", rootID: "root"))
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/loans", "/nodes/object/details", "/nodes/roots"])
    }

    func testOpenJoinedLoanUsesVerifiedShareNotPersonalDestination() async throws {
        let shares = """
        {"owned":[],"joined":[\(shareJSON)]}
        """
        let transport = OverviewTransport([loansJSON, detailJSON, "[]", shares,
                                           shareJSON, roomsJSON, shareJSON, detailJSON,
                                           shareJSON, roomsJSON, shareJSON])
        let api = try await authenticated(transport)
        let result = try await LoansService(api: api, generation: await api.sessionGeneration).navigationTarget(loanID: "loan")
        XCTAssertEqual(result, .shared(shareID: "home", nodeID: "object"))
        let requests = await transport.requests
        XCTAssertEqual(requests.prefix(4).compactMap { $0.url?.path }, ["/loans", "/nodes/object/details", "/nodes/roots", "/shares"])
    }

    func testLoanRecordAloneDoesNotGrantNodeAccess() async throws {
        let transport = OverviewTransport([loansJSON, detailJSON, "[]", #"{"owned":[],"joined":[]}"#])
        let api = try await authenticated(transport)
        do {
            _ = try await LoansService(api: api, generation: await api.sessionGeneration).navigationTarget(loanID: "loan")
            XCTFail("Loan record without node scope must not navigate")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .forbidden) }
    }

    private func decode<T: Decodable>(_ type: T.Type, _ text: String) throws -> T {
        try JSONDecoder().decode(type, from: Data(text.utf8))
    }

    private func authenticated(_ transport: OverviewTransport) async throws -> APIClient {
        let date = "2026-12-01T00:00:00Z"
        let user = AuthUser(id: "viewer", name: "Viewer", email: "viewer@example.invalid", emailVerified: true, createdAt: date, updatedAt: date)
        let info = AuthSessionDetails(id: "fixture", userId: "viewer", expiresAt: "2099-01-01T00:00:00Z", token: "fixture-token", createdAt: date, updatedAt: date)
        let saved = StoredAuthState(session: .init(user: user, session: info), cookies: [.init(name: "better-auth.session_token", value: fixtureSignedSessionCookie(info.token))], origin: "https://fixture.invalid")
        let api = APIClient(config: .init(baseURL: try XCTUnwrap(URL(string: "https://fixture.invalid"))), transport: transport, sessionStore: OverviewSessionStore(saved))
        _ = try await AuthService(api: api).restoreSession()
        return api
    }

    private var shareJSON: String {
        """
        {"id":"home","kind":"home","nodeId":"root","title":"Casa","metadata":{},"role":"viewer","owner":{"userId":"owner","name":"Owner","email":"owner@example.invalid","image":null},"members":[{"id":"member","userId":"viewer","name":"Viewer","email":"viewer@example.invalid","image":null,"role":"viewer","nodeIds":["visible"],"joinedAt":"2026-12-01T00:00:00Z"}],"roomsCount":1,"itemsCount":1,"createdAt":"2026-12-01T00:00:00Z"}
        """
    }

    private var roomsJSON: String {
        """
        [{"nodeId":"visible","title":"Sala","metadata":{},"itemsCount":1,"shared":true,"memberIds":["member"],"updatedAt":"2026-12-01T00:00:00Z"},{"nodeId":"private","title":"Quarto","metadata":{},"itemsCount":1,"shared":false,"memberIds":[],"updatedAt":"2026-12-01T00:00:00Z"}]
        """
    }

    private var loansJSON: String { """
        {"lent":[\(loan("loan", node: "object", room: "visible", status: "out"))],"borrowed":[]}
        """
    }

    private func path(_ ids: [String]) -> String {
        "[" + ids.map { "{\"id\":\"\($0)\",\"title\":\"\($0)\"}" }.joined(separator: ",") + "]"
    }

    private func loan(_ id: String, node: String, room: String, status: String) -> String {
        """
        {"id":"\(id)","node":{"id":"\(node)","title":"Item","metadata":{},"path":\(path(["root", room, node]))},"borrower":{"userId":null,"name":"Ana","image":null},"lentBy":{"userId":"viewer","name":"Viewer","image":null},"dueOn":null,"returnedAt":null,"status":"\(status)","createdAt":"2026-12-01T00:00:00Z"}
        """
    }

    private func request(_ id: String, status: String, date: String) -> String {
        """
        {"id":"\(id)","question":"Chave","status":"\(status)","askedBy":{"userId":"viewer","name":"Viewer","email":"viewer@example.invalid","image":null},"suggestion":null,"found":null,"resolvedBy":null,"resolvedAt":null,"repliesCount":0,"replies":[],"createdAt":"\(date)"}
        """
    }

    private func nodeList(_ id: String, parent: String?, ancestors: [String]) -> String {
        let parentValue = parent.map { "\"\($0)\"" } ?? "null"
        return """
        {"id":"\(id)","parentId":\(parentValue),"title":"Item","description":null,"metadata":{},"childrenCount":0,"sortKey":"a","createdAt":"2026-12-01T00:00:00Z","updatedAt":"2026-12-01T00:00:00Z","thumbnailUrl":null,"ancestors":\(path(ancestors))}
        """
    }

    private var detailJSON: String {
        """
        {"node":\(nodeList("object", parent: "visible", ancestors: [])),"path":\(path(["root","visible","object"])),"images":[],"properties":[],"reminders":[],"history":[]}
        """
    }
}

private actor OverviewTransport: HTTPTransport {
    private var responses: [String]
    var requests: [URLRequest] = []
    init(_ responses: [String]) { self.responses = responses }
    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw SharingLoanError.invalidResponse }
        return .init(data: Data(responses.removeFirst().utf8), statusCode: 200)
    }
}

private final class OverviewSessionStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?
    init(_ state: StoredAuthState) { self.state = state }
    func load() throws -> StoredAuthState? { lock.withLock { state } }
    func save(_ state: StoredAuthState) throws { lock.withLock { self.state = state } }
    func clear() throws { lock.withLock { state = nil } }
}
