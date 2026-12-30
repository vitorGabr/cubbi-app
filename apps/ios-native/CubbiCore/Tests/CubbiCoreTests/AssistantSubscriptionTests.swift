import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class AssistantSubscriptionTests: XCTestCase {
    func testHistoryMatchesOriginalWireAndBounds() throws {
        let history = (0..<10).map { index in
            AssistantMessage(id: "m\(index)", role: index.isMultiple(of: 2) ? .user : .assistant,
                             text: String(repeating: "😀", count: 2_000), references: [.init(id: "x", title: "private", path: [])])
        }
        let body = try AssistantHistory.requestBody(history)
        let root = try XCTUnwrap(JSONSerialization.jsonObject(with: body) as? [String: Any])
        let messages = try XCTUnwrap(root["messages"] as? [[String: Any]])
        XCTAssertEqual(messages.count, 7)
        XCTAssertEqual(messages.first?["id"] as? String, "m3")
        XCTAssertEqual(messages.last?["id"] as? String, "m9")
        for message in messages {
            let parts = try XCTUnwrap(message["parts"] as? [[String: String]])
            XCTAssertEqual(parts.count, 1)
            XCTAssertEqual(parts[0]["type"], "text")
            XCTAssertEqual(parts[0]["text"]?.utf16.count, 2_000)
        }
        XCTAssertFalse(String(decoding: body, as: UTF8.self).contains("private"))
        XCTAssertEqual(AssistantHistory.prompt("  passport \n"), "passport")
        XCTAssertNil(AssistantHistory.prompt(String(repeating: "😀", count: 501)))
        XCTAssertNil(AssistantHistory.prompt("  \n"))
    }

    func testSSEProtocolStreamsStatusTextAndReference() throws {
        var parser = AssistantSSEDecoder()
        let chunks = [
            #"{"type":"start","messageId":"assistant-1"}"#,
            #"{"type":"data-status","data":"searching","transient":true}"#,
            #"{"type":"text-start","id":"text"}"#,
            #"{"type":"text-delta","id":"text","delta":"Passaporte "}"#,
            #"{"type":"data-reference","data":{"id":"x","title":"Passaporte","path":[{"id":"room","title":"Quarto"},{"id":"x","title":"Passaporte"}]}}"#,
            #"{"type":"text-end","id":"text"}"#,
            #"{"type":"finish","finishReason":"stop"}"#,
            "[DONE]"
        ]
        var output: [AssistantStreamEvent] = []
        for chunk in chunks {
            XCTAssertNil(try parser.accept(line: "data: \(chunk)\r"))
            if let event = try parser.accept(line: "\r") { output.append(event) }
        }
        XCTAssertNil(try parser.finishInput())
        XCTAssertEqual(output, [
            .start("assistant-1"), .status(.searching), .textStart("text"), .textDelta(id: "text", delta: "Passaporte "),
            .reference(.init(id: "x", title: "Passaporte", path: [.init(id: "room", title: "Quarto"), .init(id: "x", title: "Passaporte")])),
            .textEnd("text"), .finished
        ])
    }

    func testIncompleteOrErroredStreamFailsAndRejectsUnopenedText() throws {
        var parser = AssistantSSEDecoder()
        _ = try parser.accept(line: #"data: {"type":"text-start","id":"t"}"#)
        _ = try parser.accept(line: "")
        XCTAssertThrowsError(try parser.finishInput()) { XCTAssertEqual($0 as? AssistantStreamError, .incomplete) }
        var wrong = AssistantSSEDecoder()
        _ = try wrong.accept(line: #"data: {"type":"text-delta","id":"t","delta":"x"}"#)
        XCTAssertThrowsError(try wrong.accept(line: ""))
        var failure = AssistantSSEDecoder()
        _ = try failure.accept(line: #"data: {"type":"error","errorText":"sensitive"}"#)
        XCTAssertThrowsError(try failure.accept(line: "")) { XCTAssertEqual($0 as? AssistantStreamError, .failed) }
    }

    func testSSEMultiLineAndReferencesFilterAncestorAndDuplicates() throws {
        var parser = AssistantSSEDecoder()
        _ = try parser.accept(line: ":keep-alive")
        _ = try parser.accept(line: #"data: {"type":"data-status", "#)
        _ = try parser.accept(line: #"data: "data":"thinking"}"#)
        XCTAssertEqual(try parser.accept(line: ""), .status(.thinking))
        let room = AssistantReference(id: "room", title: "Quarto", path: [.init(id: "room", title: "Quarto")])
        let item = AssistantReference(id: "item", title: "Livro", path: [.init(id: "room", title: "Quarto"), .init(id: "item", title: "Livro")])
        XCTAssertEqual(AssistantReference.primary([room, item, item]), [item])
        XCTAssertEqual(item.location, "Quarto")
        XCTAssertTrue(room.isEnvironment)
    }

    func testStreamReaderCountsUnknownFramesAndRejectsEventFlood() throws {
        let chunk = "data: {\"type\":\"ignored\"}\r\n\r\n"
        var reader = AssistantStreamReader(byteLimit: 1_024, eventLimit: 2)
        for byte in (chunk + chunk).utf8 { XCTAssertNil(try reader.accept(byte)) }
        XCTAssertEqual(reader.receivedEvents, 2)
        XCTAssertThrowsError(try chunk.utf8.forEach { _ = try reader.accept($0) }) { error in
            XCTAssertEqual(error as? AssistantStreamError, .failed)
        }
    }

    func testStreamReaderLimitsAllBytesIncludingKeepaliveAndStopsAtDone() throws {
        var overflow = AssistantStreamReader(byteLimit: 10, eventLimit: 100)
        for byte in ":keepalive".utf8 { XCTAssertNil(try overflow.accept(byte)) }
        XCTAssertEqual(overflow.receivedBytes, 10)
        XCTAssertThrowsError(try overflow.accept(10)) { error in
            XCTAssertEqual(error as? AssistantStreamError, .failed)
        }
        let chunk = "data: {\"type\":\"finish\",\"finishReason\":\"stop\"}\n\ndata: [DONE]\n\n"
        var reader = AssistantStreamReader(byteLimit: chunk.utf8.count, eventLimit: 2)
        var emitted: [AssistantStreamEvent] = []
        for byte in chunk.utf8 {
            if let event = try reader.accept(byte) { emitted.append(event) }
        }
        XCTAssertTrue(reader.isDone)
        XCTAssertEqual(emitted, [.finished])
        XCTAssertEqual(reader.receivedEvents, 2)
        XCTAssertNil(try reader.accept(65))
        XCTAssertTrue(try reader.finishInput().isEmpty)
    }

    func testStreamReaderCountsFinalUndelimitedFrame() throws {
        let chunk = "data: {\"type\":\"finish\",\"finishReason\":\"stop\"}"
        var reader = AssistantStreamReader(byteLimit: chunk.utf8.count, eventLimit: 1)
        for byte in chunk.utf8 { XCTAssertNil(try reader.accept(byte)) }
        XCTAssertEqual(try reader.finishInput(), [.finished])
        XCTAssertEqual(reader.receivedEvents, 1)
    }

    func testRejectedSessionInvalidationIsAccountAndGenerationScoped() async throws {
        let timestamp = "2026-01-01T00:00:00Z"
        let session = AuthSession(
            user: AuthUser(id: "fixture-owner", name: "Fixture", email: "owner@example.test", emailVerified: true, createdAt: timestamp, updatedAt: timestamp),
            session: AuthSessionDetails(id: "fixture-session", userId: "fixture-owner", expiresAt: "2099-01-01T00:00:00Z", token: "fixture-token", createdAt: timestamp, updatedAt: timestamp)
        )
        let store = AssistantFixtureStore(.init(session: session, cookies: [.init(name: "better-auth.session_token", value: fixtureSignedSessionCookie(session.session.token))], origin: "https://example.test"))
        let url = try XCTUnwrap(URL(string: "https://example.test"))
        let api = APIClient(config: .init(baseURL: url), transport: RejectAssistantFixtureTransport(), sessionStore: store)
        _ = try await api.restoreStoredSession()
        let generation = await api.sessionGeneration
        let stale = AssistantService(api: api, accountID: "fixture-owner", expectedGeneration: generation &- 1)
        do { try await stale.invalidateRejectedSession(); XCTFail("Old generation must not clear current session") }
        catch { XCTAssertNotNil(error as? APIError) }
        let wrongAccount = AssistantService(api: api, accountID: "another-owner", expectedGeneration: generation)
        do { try await wrongAccount.invalidateRejectedSession(); XCTFail("Other user must not clear current session") }
        catch { XCTAssertNotNil(error as? APIError) }
        let retained = await api.currentSession()
        XCTAssertEqual(retained, session)
        XCTAssertNotNil(try store.load())
        let current = AssistantService(api: api, accountID: "fixture-owner", expectedGeneration: generation)
        try await current.invalidateRejectedSession()
        let cleared = await api.currentSession()
        XCTAssertNil(cleared)
        XCTAssertNil(try store.load())
        let updatedGeneration = await api.sessionGeneration
        XCTAssertNotEqual(updatedGeneration, generation)
    }

    func testSubscriptionPlanAccessMatchesServerAndTemporaryNativeEntitlement() throws {
        let free = try JSONDecoder().decode(CubbiSubscription.self, from: Data(#"{"plan":"free","entitlementId":"pro","status":"inactive","productId":null,"store":null,"expiresAt":null,"willRenew":false,"syncedAt":null,"limits":{"nodes":30,"imagesPerNode":1},"usage":{"nodes":5}}"#.utf8))
        let pro = try JSONDecoder().decode(CubbiSubscription.self, from: Data(#"{"plan":"pro","entitlementId":"pro","status":"grace-period","productId":"premium","store":"APP_STORE","expiresAt":"2027-01-01T00:00:00Z","willRenew":true,"syncedAt":null,"limits":{"nodes":0,"imagesPerNode":8},"usage":{"nodes":5}}"#.utf8))
        XCTAssertEqual(CubbiPlanAccess.resolve(hasActiveEntitlement: false, server: nil).slot(photoCount: 1), .premiumRequired)
        XCTAssertEqual(CubbiPlanAccess.resolve(hasActiveEntitlement: true, server: free).imagesPerNode, 10)
        XCTAssertEqual(CubbiPlanAccess.resolve(hasActiveEntitlement: false, server: pro).slot(photoCount: 8), .limitReached)
        XCTAssertEqual(pro.status, .gracePeriod)
        XCTAssertEqual(CubbiPlanAccess.resolve(hasActiveEntitlement: false, server: free).slot(photoCount: 0), .available)
    }
}

private struct RejectAssistantFixtureTransport: HTTPTransport {
    func send(_ request: URLRequest) async throws -> HTTPResponse { throw URLError(.unsupportedURL) }
}

private final class AssistantFixtureStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var value: StoredAuthState?
    init(_ value: StoredAuthState) { self.value = value }
    func load() throws -> StoredAuthState? { lock.withLock { value } }
    func save(_ state: StoredAuthState) throws { lock.withLock { value = state } }
    func clear() throws { lock.withLock { value = nil } }
}
