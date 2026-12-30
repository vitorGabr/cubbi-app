import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class SharingLoansContractTests: XCTestCase {
    func testResolutionDistinguishesSuggestionNullAndSpecificNode() async throws {
        let transport = SharingFixtureTransport(responses: Array(repeating: requestResponse, count: 3))
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        _ = try await service.resolve(shareId: "home", requestId: "question", resolution: .suggestion)
        _ = try await service.resolve(shareId: "home", requestId: "question", resolution: .withoutLocation)
        _ = try await service.resolve(shareId: "home", requestId: "question", resolution: .node("object"))
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, Array(repeating: "/shares/home/requests/question/found", count: 3))
        XCTAssertEqual(requests.map(\.httpMethod), Array(repeating: "POST", count: 3))
        let bodies = try requests.map { request -> [String: Any] in
            try XCTUnwrap(JSONSerialization.jsonObject(with: XCTUnwrap(request.httpBody)) as? [String: Any])
        }
        XCTAssertTrue(bodies[0].isEmpty)
        XCTAssertTrue(bodies[1]["nodeId"] is NSNull)
        XCTAssertEqual(bodies[2]["nodeId"] as? String, "object")
    }

    func testLoanBodyPreservesNullDueDateAndOmitsUnknownUser() async throws {
        let transport = SharingFixtureTransport(responses: [loanResponse])
        let (api, generation) = try await authenticated(transport)
        let loan = try await LoansService(api: api, generation: generation).lend(
            nodeId: "object",
            input: .init(borrowerUserId: nil, borrowerName: "  Ana   ", dueOn: nil)
        )
        XCTAssertEqual(loan.status, .out)
        let requests = await transport.requests
        XCTAssertEqual(requests.first?.url?.path, "/nodes/object/loans")
        let body = try XCTUnwrap(JSONSerialization.jsonObject(with: XCTUnwrap(requests.first?.httpBody)) as? [String: Any])
        XCTAssertNil(body["borrowerUserId"])
        XCTAssertEqual(body["borrowerName"] as? String, "Ana")
        XCTAssertTrue(body["dueOn"] is NSNull)
    }

    func testInvitePathsValidatedBeforeNetwork() async throws {
        let transport = SharingFixtureTransport(responses: [])
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        do {
            _ = try await service.previewInvite("https://example.org/a")
            XCTFail("Invalid code should fail")
        } catch let error as SharingLoanError {
            XCTAssertEqual(error, .invalidIdentifier)
        }
        do {
            _ = try await service.share("../secret")
            XCTFail("Invalid share identifier should fail")
        } catch let error as SharingLoanError {
            XCTAssertEqual(error, .invalidIdentifier)
        }
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    func testJoinedHomeDoesNotExposeUnassignedPrivateRooms() throws {
        let share = try JSONDecoder().decode(Share.self, from: Data(shareJSON.utf8))
        let rooms = try JSONDecoder().decode([ShareRoom].self, from: Data(roomsJSON.utf8))
        let root = NodePathItem(id: "root", title: "Casa")
        let visible = NodePathItem(id: "visible", title: "Sala")
        let hidden = NodePathItem(id: "hidden", title: "Quarto")
        let item = NodePathItem(id: "item", title: "Chave")
        XCTAssertTrue(SharingService.permits(nodeId: "item", path: [root, visible, item], share: share, rooms: rooms))
        XCTAssertFalse(SharingService.permits(nodeId: "item", path: [root, hidden, item], share: share, rooms: rooms))
        XCTAssertFalse(SharingService.permits(nodeId: "item", path: [root, item], share: share, rooms: rooms))
    }

    func testRoomsServiceFiltersByMembershipEvenWithExcessResponse() async throws {
        let transport = SharingFixtureTransport(responses: [shareJSON, roomsJSON, shareJSON])
        let (api, generation) = try await authenticated(transport)
        let rooms = try await SharingService(api: api, generation: generation).rooms("home")
        XCTAssertEqual(rooms.map(\.nodeId), ["visible"])
    }

    func testRoleChangeWithinPermissionSnapshotDeniesBeforeFetchingDetails() async throws {
        let transport = SharingFixtureTransport(responses: [ownerJSON, roomsJSON, shareJSON])
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        do {
            _ = try await service.sharedNodeDetails(shareId: "home", nodeId: "object")
            XCTFail("An owner snapshot must not survive downgrade")
        } catch let error as SharingLoanError {
            XCTAssertEqual(error, .forbidden)
        }
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/shares/home", "/shares/home/rooms", "/shares/home"])
    }

    func testRoleDowngradeAcrossConsistentSnapshotsStillDeniesRenderingDetails() async throws {
        let transport = SharingFixtureTransport(responses: [
            ownerJSON, roomsJSON, ownerJSON, detailJSON,
            shareJSON, roomsJSON, shareJSON
        ])
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        do {
            _ = try await service.sharedNodeDetails(shareId: "home", nodeId: "object")
            XCTFail("Details fetched with owner rights must be discarded after downgrade")
        } catch let error as SharingLoanError {
            XCTAssertEqual(error, .forbidden)
        }
        let requests = await transport.requests
        XCTAssertEqual(requests.count, 7)
        XCTAssertEqual(requests[3].url?.path, "/nodes/object/details")
    }

    func testRoomRevocationDuringChildrenReadDeniesReturningResults() async throws {
        let revokedRooms = roomsJSON.replacingOccurrences(of: #""shared":true,"memberIds":["member"]"#, with: #""shared":false,"memberIds":[]"#)
        let transport = SharingFixtureTransport(responses: [
            shareJSON, roomsJSON, shareJSON, "[]",
            shareJSON, revokedRooms, shareJSON
        ])
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        let parent = try JSONDecoder().decode(NodeDetails.self, from: Data(detailJSON.utf8))
        do {
            _ = try await service.sharedChildren(shareId: "home", parent: parent)
            XCTFail("A revoked room must not display results fetched before revocation")
        } catch let error as SharingLoanError {
            XCTAssertEqual(error, .forbidden)
        }
        let requests = await transport.requests
        XCTAssertEqual(requests[3].url?.path, "/nodes/object/children")
    }

    func testUnchangedRoomSnapshotAllowsScopedDetails() async throws {
        let transport = SharingFixtureTransport(responses: [
            shareJSON, roomsJSON, shareJSON, detailJSON,
            shareJSON, roomsJSON, shareJSON
        ])
        let (api, generation) = try await authenticated(transport)
        let result = try await SharingService(api: api, generation: generation).sharedNodeDetails(shareId: "home", nodeId: "object")
        XCTAssertEqual(result.node.id, "object")
    }

    func testAmbiguousQuestionAndInviteCannotRepeatSameWrite() async throws {
        let transport = SharingFixtureTransport(responses: ["{}", "{}"], statuses: [503, 200])
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        for _ in 0..<2 {
            do {
                _ = try await service.createRequest(shareId: "home", question: "  Chave ")
                XCTFail("Unconfirmed writes must require reconciliation")
            } catch let error as SharingLoanError { XCTAssertEqual(error, .reconciliationRequired) }
        }
        for _ in 0..<2 {
            do {
                _ = try await service.createInvite(shareId: "home", input: .init(role: .viewer, nodeIds: ["visible"]))
                XCTFail("A committed response that cannot decode must also require reconciliation")
            } catch let error as SharingLoanError { XCTAssertEqual(error, .reconciliationRequired) }
        }
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/shares/home/requests", "/shares/home/invites"])
    }

    func testRequestLimitsUseUTF16() async throws {
        let transport = SharingFixtureTransport(responses: [])
        let (api, generation) = try await authenticated(transport)
        let service = SharingService(api: api, generation: generation)
        do {
            _ = try await service.createRequest(shareId: "home", question: String(repeating: "😀", count: 101))
            XCTFail("Question exceeds 200 UTF-16 code units")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .invalidInput) }
        do {
            _ = try await service.reply(shareId: "home", requestId: "question", body: String(repeating: "😀", count: 501))
            XCTFail("Reply exceeds 1000 UTF-16 code units")
        } catch let error as SharingLoanError { XCTAssertEqual(error, .invalidInput) }
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    func testJoinedRoomTrimsOuterAncestorFromDetails() async throws {
        let room = shareJSON.replacingOccurrences(of: #""kind":"home","nodeId":"root""#, with: #""kind":"room","nodeId":"visible""#)
        let transport = SharingFixtureTransport(responses: [room, roomsJSON, room, detailJSON, room, roomsJSON, room])
        let (api, generation) = try await authenticated(transport)
        let value = try await SharingService(api: api, generation: generation).sharedNodeDetails(shareId: "home", nodeId: "object")
        XCTAssertEqual(value.path.map(\.id), ["visible", "object"])
        XCTAssertEqual(value.node.parentId, "visible")
    }

    func testRequestsListRedactsUnassignedLocationAndTrimsOuterAncestor() async throws {
        let room = shareJSON.replacingOccurrences(of: #""kind":"home","nodeId":"root""#, with: #""kind":"room","nodeId":"visible""#)
        var result = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(requestResponse.utf8)) as? [String: Any])
        result["suggestion"] = [
            "id": "object", "title": "Chave", "metadata": [:],
            "path": [["id": "root", "title": "Privado"], ["id": "visible", "title": "Sala"]],
            "lastActor": NSNull(), "lastActivityAt": "2026-12-01T00:00:00Z"
        ] as [String: Any]
        result["found"] = [
            "id": "private", "title": "Privado", "metadata": [:],
            "path": [["id": "root", "title": "Privado"], ["id": "hidden", "title": "Quarto"]],
            "lastActor": NSNull(), "lastActivityAt": "2026-12-01T00:00:00Z"
        ] as [String: Any]
        let data = try JSONSerialization.data(withJSONObject: [result])
        let list = try XCTUnwrap(String(data: data, encoding: .utf8))
        let transport = SharingFixtureTransport(responses: [room, roomsJSON, room, list, room, roomsJSON, room])
        let (api, generation) = try await authenticated(transport)
        let requests = try await SharingService(api: api, generation: generation).requests(shareId: "home")
        XCTAssertEqual(requests.first?.suggestion?.path.map(\.id), ["visible"])
        XCTAssertNil(requests.first?.found)
    }

    func testActivityRedactsPlaceOutsideVisibleNodePath() async throws {
        let activity = """
        [{"kind":"moved","actor":null,"node":{"id":"object","title":"Chave","metadata":{}},"place":{"id":"hidden","title":"Privado"},"borrowerName":null,"at":"2026-12-01T00:00:00Z"}]
        """
        let transport = SharingFixtureTransport(responses: [shareJSON, roomsJSON, shareJSON, activity, detailJSON, shareJSON, roomsJSON, shareJSON])
        let (api, generation) = try await authenticated(transport)
        let entries = try await SharingService(api: api, generation: generation).activity(shareId: "home")
        XCTAssertEqual(entries.first?.node.id, "object")
        XCTAssertNil(entries.first?.place)
    }

    func testLoanCalendarAndReminderValidation() throws {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = try XCTUnwrap(TimeZone(identifier: "America/Sao_Paulo"))
        let now = try XCTUnwrap(LoanSchedule.parse("2027-01-31", calendar: calendar))
        let month = try XCTUnwrap(LoanSchedule.dueDate(.month, now: now, calendar: calendar))
        XCTAssertEqual(LoanSchedule.dateString(month, calendar: calendar), "2027-02-28")
        XCTAssertNil(LoanSchedule.parse("2027-02-31", calendar: calendar))
        XCTAssertNil(LoanSchedule.upcomingReminder(dueOn: "2027-01-31", at: "09:00", now: now, calendar: calendar))
        let reminder = try XCTUnwrap(LoanSchedule.upcomingReminder(dueOn: "2027-02-02", at: "09:30", now: now, calendar: calendar))
        XCTAssertEqual(LoanSchedule.dateString(reminder, calendar: calendar), "2027-02-01")
        XCTAssertEqual(calendar.component(.hour, from: reminder), 9)
        XCTAssertEqual(calendar.component(.minute, from: reminder), 30)
        var buddhist = Calendar(identifier: .buddhist)
        buddhist.timeZone = calendar.timeZone
        XCTAssertEqual(LoanSchedule.dateString(now, calendar: buddhist), "2027-01-31")
    }

    private func authenticated(_ transport: SharingFixtureTransport) async throws -> (APIClient, UInt64) {
        let date = "2026-12-01T00:00:00Z"
        let user = AuthUser(id: "viewer", name: "Viewer", email: "viewer@example.invalid", emailVerified: true, createdAt: date, updatedAt: date)
        let info = AuthSessionDetails(id: "fixture", userId: "viewer", expiresAt: "2099-01-01T00:00:00Z", token: "fixture-token", createdAt: date, updatedAt: date)
        let saved = StoredAuthState(session: .init(user: user, session: info), cookies: [.init(name: "better-auth.session_token", value: fixtureSignedSessionCookie(info.token))], origin: "https://fixture.invalid")
        let api = APIClient(config: .init(baseURL: try XCTUnwrap(URL(string: "https://fixture.invalid"))), transport: transport, sessionStore: SharingFixtureStore(saved))
        _ = try await AuthService(api: api).restoreSession()
        return (api, await api.sessionGeneration)
    }

    private var requestResponse: String {
        """
        {"id":"question","question":"Chave","status":"found","askedBy":{"userId":"viewer","name":"Viewer","email":"viewer@example.invalid","image":null},"suggestion":null,"found":null,"resolvedBy":null,"resolvedAt":null,"repliesCount":0,"replies":[],"createdAt":"2026-12-01T00:00:00Z"}
        """
    }
    private var loanResponse: String {
        """
        {"id":"loan","node":{"id":"object","title":"Chave","metadata":{},"path":[]},"borrower":{"userId":null,"name":"Ana","image":null},"lentBy":{"userId":"viewer","name":"Viewer","image":null},"dueOn":null,"returnedAt":null,"status":"out","createdAt":"2026-12-01T00:00:00Z"}
        """
    }
    private var shareJSON: String {
        """
        {"id":"home","kind":"home","nodeId":"root","title":"Casa","metadata":{},"role":"viewer","owner":{"userId":"owner","name":"Owner","email":"owner@example.invalid","image":null},"members":[{"id":"member","userId":"viewer","name":"Viewer","email":"viewer@example.invalid","image":null,"role":"viewer","nodeIds":["visible"],"joinedAt":"2026-12-01T00:00:00Z"}],"roomsCount":2,"itemsCount":2,"createdAt":"2026-12-01T00:00:00Z"}
        """
    }
    private var ownerJSON: String {
        """
        {"id":"home","kind":"home","nodeId":"root","title":"Casa","metadata":{},"role":"owner","owner":{"userId":"viewer","name":"Viewer","email":"viewer@example.invalid","image":null},"members":[],"roomsCount":2,"itemsCount":2,"createdAt":"2026-12-01T00:00:00Z"}
        """
    }
    private var detailJSON: String {
        """
        {"node":{"id":"object","parentId":"visible","title":"Chave","description":null,"metadata":{},"childrenCount":0,"sortKey":"a","createdAt":"2026-12-01T00:00:00Z","updatedAt":"2026-12-01T00:00:00Z"},"path":[{"id":"root","title":"Casa"},{"id":"visible","title":"Sala"},{"id":"object","title":"Chave"}],"images":[],"properties":[],"reminders":[],"history":[]}
        """
    }
    private var roomsJSON: String {
        """
        [{"nodeId":"visible","title":"Sala","metadata":{},"itemsCount":1,"shared":true,"memberIds":["member"],"updatedAt":"2026-12-01T00:00:00Z"},{"nodeId":"hidden","title":"Quarto","metadata":{},"itemsCount":1,"shared":false,"memberIds":[],"updatedAt":"2026-12-01T00:00:00Z"},{"nodeId":"not-assigned","title":"Outro","metadata":{},"itemsCount":1,"shared":true,"memberIds":[],"updatedAt":"2026-12-01T00:00:00Z"}]
        """
    }
}

private actor SharingFixtureTransport: HTTPTransport {
    var requests: [URLRequest] = []
    private var responses: [String]
    private var statuses: [Int]
    init(responses: [String], statuses: [Int] = []) { self.responses = responses; self.statuses = statuses }
    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw SharingLoanError.invalidResponse }
        let status = statuses.isEmpty ? 200 : statuses.removeFirst()
        return HTTPResponse(data: Data(responses.removeFirst().utf8), statusCode: status)
    }
}

private final class SharingFixtureStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?
    init(_ state: StoredAuthState) { self.state = state }
    func load() throws -> StoredAuthState? { lock.withLock { state } }
    func save(_ state: StoredAuthState) throws { lock.withLock { self.state = state } }
    func clear() throws { lock.withLock { state = nil } }
}
