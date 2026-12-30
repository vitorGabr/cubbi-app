import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class ExtrasTransportTests: XCTestCase {
    func testPropertyReminderAndInsightsWireContracts() async throws {
        let property = NodeProperty(id: "p1", nodeId: "n1", kind: .price, label: nil,
                                    value: .money(amountCents: 49990), createdAt: timestamp, updatedAt: timestamp)
        let reminder = NodeReminder(id: "r1", nodeId: "n1", nodeTitle: "Caixa",
                                    scheduledAt: "2099-01-01T12:00:00Z", timezone: "America/Sao_Paulo",
                                    kind: .confirm, repeatDays: [0, 2], status: .active,
                                    createdAt: timestamp, updatedAt: timestamp)
        let preferences = ReminderPreferences(reminderTime: "09:30", timezone: "America/Sao_Paulo")
        let insight = InventoryInsights(today: "2026-12-28", value: .init(totalCents: 0, pricedItems: 0, environments: []),
                                        deadlines: [], outOfStock: [], damaged: [])
        let transport = ExtrasFixtureTransport([
            try response([property]), try response(property), try response(property), empty(),
            try response([reminder]), try response([reminder]), try response(reminder), try response(reminder), empty(),
            try response(preferences), try response(preferences), try response(insight)
        ])
        let api = try makeAPI(transport)
        _ = try await AuthService(api: api).restoreSession()
        let generation = await api.sessionGeneration
        let service = InventoryExtrasService(api: api, expectedGeneration: generation)

        let properties = try await service.properties(nodeID: "n1")
        XCTAssertEqual(properties, [property])
        _ = try await service.createProperty(nodeID: "n1", draft: property.draft)
        _ = try await service.updateProperty(nodeID: "n1", existing: property, draft: property.draft)
        try await service.deleteProperty(nodeID: "n1", propertyID: "p1")
        let nodeReminders = try await service.nodeReminders(nodeID: "n1")
        XCTAssertEqual(nodeReminders, [reminder])
        _ = try await service.upcomingReminders(limit: 5)
        let input = ReminderInput(scheduledAt: reminder.scheduledAt, timezone: reminder.timezone, kind: reminder.kind, repeatDays: [2, 0])
        _ = try await service.createReminder(nodeID: "n1", input: input)
        _ = try await service.updateReminder(nodeID: "n1", reminderID: "r1", input: input)
        try await service.cancelReminder(nodeID: "n1", reminderID: "r1")
        let savedPreferences = try await service.reminderPreferences()
        XCTAssertEqual(savedPreferences, preferences)
        _ = try await service.updateReminderPreferences(.init(reminderTime: "09:30", timezone: preferences.timezone))
        let result = try await service.insights()
        XCTAssertEqual(result, insight)

        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, [
            "/nodes/n1/properties", "/nodes/n1/properties", "/nodes/n1/properties/p1", "/nodes/n1/properties/p1",
            "/nodes/n1/reminders", "/reminders", "/nodes/n1/reminders", "/nodes/n1/reminders/r1", "/nodes/n1/reminders/r1",
            "/me/reminder-preferences", "/me/reminder-preferences", "/insights"
        ])
        XCTAssertEqual(requests.map(\.httpMethod), ["GET","POST","PATCH","DELETE","GET","GET","POST","PATCH","DELETE","GET","PATCH","GET"])
        XCTAssertEqual(requests[5].url?.query, "limit=5")
        let createBody = try object(requests[1])
        XCTAssertEqual(createBody["kind"] as? String, "price")
        let updateBody = try object(requests[2])
        XCTAssertNil(updateBody["kind"])
        XCTAssertNil(updateBody["label"])
        let value = try XCTUnwrap(updateBody["value"] as? [String: Any])
        XCTAssertEqual(value["amountCents"] as? Int, 49990)
        XCTAssertEqual(try object(requests[6])["repeatDays"] as? [Int], [0, 2])
        XCTAssertEqual(try object(requests[10])["reminderTime"] as? String, "09:30")
        XCTAssertTrue(requests.allSatisfy { $0.value(forHTTPHeaderField: "Cookie") == "better-auth.session_token=\(fixtureSignedSessionCookie("fixture"))" })
    }

    func testInvalidIdentifierAndChangedTypeNeverReachNetwork() async throws {
        let transport = ExtrasFixtureTransport([])
        let api = try makeAPI(transport)
        _ = try await AuthService(api: api).restoreSession()
        let generation = await api.sessionGeneration
        let service = InventoryExtrasService(api: api, expectedGeneration: generation)
        do {
            _ = try await service.properties(nodeID: "../other")
            XCTFail("Malformed identifier must not be requested")
        } catch let error as InventoryExtraValidationError {
            XCTAssertEqual(error, .invalidIdentifier)
        }
        let existing = NodeProperty(id: "p1", nodeId: "n1", kind: .custom, label: "A", value: .text("A"),
                                    createdAt: timestamp, updatedAt: timestamp)
        do {
            _ = try await service.updateProperty(nodeID: "n1", existing: existing, draft: .init(kind: .custom, label: "A", value: .number(2)))
            XCTFail("Property type must stay locked when editing")
        } catch let error as InventoryExtraValidationError {
            XCTAssertEqual(error, .propertyTypeChanged)
        }
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    func testOldGenerationCannotAccessExtrasAfterSignout() async throws {
        let transport = ExtrasFixtureTransport([empty()])
        let api = try makeAPI(transport)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        let generation = await api.sessionGeneration
        let service = InventoryExtrasService(api: api, expectedGeneration: generation)
        try await auth.signOut()
        do {
            _ = try await service.upcomingReminders()
            XCTFail("Old account must not access reminders")
        } catch {}
        let requests = await transport.requests
        XCTAssertEqual(requests.count, 1)
        XCTAssertEqual(requests.first?.url?.path, "/api/auth/sign-out")
    }

    func testServiceCachesLiveResponseAndInvalidatesOnWriteAndDenial() async throws {
        let node = Node(id: "n1", parentId: nil, title: "Room", description: nil, metadata: [:], childrenCount: 0,
                        sortKey: "n1", createdAt: timestamp, updatedAt: timestamp)
        let item = NodeListItem(node: node, thumbnailUrl: nil, ancestors: [])
        let reminder = NodeReminder(id: "r1", nodeId: "n1", nodeTitle: "Room", scheduledAt: "2099-01-01T12:00:00Z",
            timezone: "UTC", kind: .confirm, repeatDays: [], status: .active, createdAt: timestamp, updatedAt: timestamp)
        let denial = HTTPResponse(data: Data(#"{"code":"forbidden","message":"Denied"}"#.utf8), statusCode: 403)
        let transport = ExtrasFixtureTransport([try response([reminder]), empty(), try response([reminder]), denial])
        let api = try makeAPI(transport)
        _ = try await AuthService(api: api).restoreSession()
        let generation = await api.sessionGeneration
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([item])
        let repository = NodeRepository(store: store, remote: NodeRemote(api: api, expectedGeneration: generation))
        let service = InventoryExtrasService(api: api, expectedGeneration: generation, repository: repository)

        _ = try await service.upcomingReminders()
        let cached = try await service.cachedUpcomingReminders()
        XCTAssertEqual(cached, [reminder])
        try await service.cancelReminder(nodeID: "n1", reminderID: "r1")
        let invalidated = try await service.cachedUpcomingReminders()
        XCTAssertNil(invalidated)
        _ = try await service.upcomingReminders()
        do {
            _ = try await service.properties(nodeID: "n1")
            XCTFail("Denied node data should not be returned")
        } catch let error as APIError {
            XCTAssertEqual(error.statusCode, 403)
        }
        let afterDenial = try await repository.localRoots()
        let deniedCache = try await service.cachedUpcomingReminders()
        XCTAssertTrue(afterDenial.isEmpty)
        XCTAssertNil(deniedCache)
    }

    func testFilteredRemotePagePreservesServerConsumedOffset() async throws {
        let root = Node(id: "root", parentId: nil, title: "Room", description: nil, metadata: [:], childrenCount: 1,
                        sortKey: "a", createdAt: timestamp, updatedAt: timestamp)
        let known = Node(id: "known", parentId: root.id, title: "Item", description: nil, metadata: [:], childrenCount: 0,
                        sortKey: "a", createdAt: timestamp, updatedAt: timestamp)
        let hidden = Node(id: "hidden", parentId: "shared", title: "Private", description: nil, metadata: [:], childrenCount: 0,
                        sortKey: "b", createdAt: timestamp, updatedAt: timestamp)
        let visible = NodeListItem(node: known, thumbnailUrl: nil, ancestors: [.init(id: root.id, title: root.title)])
        let foreign = NodeListItem(node: hidden, thumbnailUrl: nil, ancestors: [.init(id: "shared", title: "Shared")])
        let first = NodeSearchResult(data: [foreign, visible], meta: .init(total: 3, limit: 2, offset: 0))
        let second = NodeSearchResult(data: [foreign], meta: .init(total: 3, limit: 2, offset: 2))
        let transport = ExtrasFixtureTransport([try response(first), try response(second)])
        let api = try makeAPI(transport)
        _ = try await AuthService(api: api).restoreSession()
        let generation = await api.sessionGeneration
        let store = try NodeStore(accountID: "owner")
        try await store.reconcileRoots([NodeListItem(node: root, thumbnailUrl: nil, ancestors: [])])
        let repository = NodeRepository(store: store, remote: NodeRemote(api: api, expectedGeneration: generation))

        let page = try await repository.remoteSearchPage("item", limit: 2)
        XCTAssertEqual(page.result.data.map(\.id), ["known"])
        XCTAssertEqual(page.result.meta.total, 1)
        XCTAssertEqual(page.nextOffset, 2)
        XCTAssertTrue(page.isFiltered)
        let last = try await repository.remoteSearchPage("item", limit: 2, offset: 2)
        XCTAssertTrue(last.result.data.isEmpty)
        XCTAssertNil(last.nextOffset)
        XCTAssertTrue(last.isFiltered)
    }

    private var timestamp: String { "2026-12-28T00:00:00Z" }

    private func makeAPI(_ transport: ExtrasFixtureTransport) throws -> APIClient {
        let session = AuthSession(user: .init(id: "owner", name: "Ana", email: "test@example.invalid",
                                             emailVerified: true, createdAt: timestamp, updatedAt: timestamp),
                                  session: .init(id: "session", userId: "owner", expiresAt: "2099-12-31T00:00:00Z",
                                                 token: "fixture", createdAt: timestamp, updatedAt: timestamp))
        let stored = StoredAuthState(session: session,
                                     cookies: [SessionCookie(name: "better-auth.session_token", value: fixtureSignedSessionCookie(session.session.token))],
                                     origin: "https://fixture.example")
        return APIClient(config: .init(baseURL: try XCTUnwrap(URL(string: stored.origin))),
                         transport: transport, sessionStore: ExtrasFixtureStore(stored))
    }

    private func response<T: Encodable>(_ value: T) throws -> HTTPResponse {
        HTTPResponse(data: try JSONEncoder().encode(value), statusCode: 200)
    }

    private func empty() -> HTTPResponse { HTTPResponse(data: Data(), statusCode: 204) }

    private func object(_ request: URLRequest) throws -> [String: Any] {
        try XCTUnwrap(JSONSerialization.jsonObject(with: XCTUnwrap(request.httpBody)) as? [String: Any])
    }
}

private actor ExtrasFixtureTransport: HTTPTransport {
    private var responses: [HTTPResponse]
    private(set) var requests: [URLRequest] = []

    init(_ responses: [HTTPResponse]) { self.responses = responses }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw URLError(.badServerResponse) }
        return responses.removeFirst()
    }
}

private final class ExtrasFixtureStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?

    init(_ state: StoredAuthState) { self.state = state }
    func load() throws -> StoredAuthState? { lock.withLock { state } }
    func save(_ state: StoredAuthState) throws { lock.withLock { self.state = state } }
    func clear() throws { lock.withLock { state = nil } }
}
