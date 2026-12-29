import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class SettingsIntegrationTests: XCTestCase {
    func testVersionComparisonAndOptionalOrRequiredVisibility() throws {
        XCTAssertTrue(AppVersionRule.isNewer("2.10", than: "2.9.99"))
        XCTAssertFalse(AppVersionRule.isNewer("1.2.0", than: "1.2"))
        XCTAssertFalse(AppVersionRule.isNewer("1.02", than: "1.2.0"))
        XCTAssertFalse(AppVersionRule.isNewer("v2.0", than: "1.0"))
        XCTAssertFalse(AppVersionRule.isNewer("1..2", than: "1.0"))
        XCTAssertFalse(AppVersionRule.isNewer("٢.١", than: "1.0"))
        let storeURL = try XCTUnwrap(URL(string: "https://apps.apple.com/app/id123"))
        let optional = PlatformUpdate(latestVersion: "3.0", storeUrl: storeURL)
        let required = PlatformUpdate(latestVersion: "3.0", required: true, storeUrl: storeURL)
        XCTAssertEqual(AppVersionRule.visibleUpdate(.init(ios: optional), current: "2.0", dismissed: nil), optional)
        XCTAssertNil(AppVersionRule.visibleUpdate(.init(ios: optional), current: "2.0", dismissed: "3.0"))
        XCTAssertEqual(AppVersionRule.visibleUpdate(.init(ios: required), current: "2.0", dismissed: "3.0"), required)
        XCTAssertNil(AppVersionRule.visibleUpdate(.init(ios: required), current: "3.0", dismissed: nil))
        XCTAssertNil(AppVersionRule.visibleUpdate(.init(ios: nil), current: "2.0", dismissed: nil))
    }

    func testUpdateAPIUsesCurrentPlatformAndNoSessionRequired() async throws {
        let payload = Data(#"{"ios":{"latestVersion":"2.1.0","storeUrl":"https://apps.apple.com/app/id123"},"android":{"latestVersion":"9.0","storeUrl":"https://play.google.com/app"}}"#.utf8)
        let transport = SettingsFixtureTransport([.init(data: payload, statusCode: 200)])
        let api = makeAPI(transport: transport)
        let result = try await AppVersionService(api: api).check(current: "2.0.6", dismissedVersion: nil)
        XCTAssertEqual(result?.latestVersion, "2.1.0")
        XCTAssertEqual(result?.required, false)
        XCTAssertNil(result?.title)
        let requests = await transport.requests
        XCTAssertEqual(requests.first?.url?.path, "/app/version")
        XCTAssertNil(requests.first?.value(forHTTPHeaderField: "Cookie"))
    }

    func testUpdateRejectsInvalidStoreLinks() {
        for invalid in [
            "https://apps.apple.com.evil.example/app/id123",
            "javascript:alert(1)",
            "http://apps.apple.com/app/id123",
            "https://apps.apple.com/"
        ] {
            let value = "{\"ios\":{\"latestVersion\":\"2.1\",\"storeUrl\":\"\(invalid)\"}}"
            XCTAssertThrowsError(try JSONDecoder().decode(AppVersionPayload.self, from: Data(value.utf8)))
        }
    }

    func testLanguagePreferenceAndDeletionConfirmationUseSelectedLocale() {
        XCTAssertEqual(AppLanguage.match(["fr-FR", "es-MX"]), .spanish)
        XCTAssertEqual(AppLanguage.match(["en_GB", "pt-BR"]), .english)
        XCTAssertEqual(AppLanguage.match(["pt-PT"]), .portuguese)
        XCTAssertEqual(AppLanguage.match(["de-DE"]), .portuguese)
        XCTAssertEqual(LanguagePreference.system.resolved(preferredLanguages: ["es-ES"]), .spanish)
        XCTAssertEqual(LanguagePreference.english.resolved(preferredLanguages: ["pt-BR"]), .english)
        XCTAssertEqual(AppLanguage.portuguese.accountDeletionWord, "EXCLUIR")
        XCTAssertEqual(AppLanguage.english.accountDeletionWord, "DELETE")
        XCTAssertEqual(AppLanguage.spanish.accountDeletionWord, "ELIMINAR")
    }

    func testPendingInviteSurvivesStoreReuseAndOnlyConsumesMatchingPreview() async throws {
        let values = SettingsFixtureValues()
        let invites = PendingInviteStore(storage: values)
        try await invites.save(code: "  ax-123  ")
        let newer = PendingInviteStore(storage: values)
        let original = try await newer.peek()
        XCTAssertEqual(original, "AX-123")
        try await invites.save(code: "XY-987")
        let stale = try await newer.consume(expected: "AX-123")
        XCTAssertFalse(stale)
        let remaining = try await newer.peek()
        XCTAssertEqual(remaining, "XY-987")
        let consumed = try await newer.consume(expected: "xy-987")
        XCTAssertTrue(consumed)
        let cleared = try await invites.peek()
        XCTAssertNil(cleared)
        do {
            try await invites.save(code: "x!")
            XCTFail("Invalid invite accepted")
        } catch let error as APIError { XCTAssertEqual(error.code, "invalid-invite-code") }
    }

    func testExpoTokenValidationAndPushRegistrationNeverUsesRawAPNSToken() async throws {
        XCTAssertNil(ExpoPushToken(String(repeating: "a", count: 64)))
        XCTAssertNil(ExpoPushToken("ExpoPushToken[]"))
        XCTAssertNil(ExpoPushToken("ExpoPushToken[bad token]"))
        XCTAssertNotNil(ExpoPushToken("ExponentPushToken[test]"))
        let token = try XCTUnwrap(ExpoPushToken("ExpoPushToken[fixture-token]"))
        let push = Data(#"{"id":"24e3e914-355a-4d27-bd68-162f356a94e9","token":"ExpoPushToken[fixture-token]","platform":"ios","active":true,"lastSeenAt":"2026-01-01T00:00:00Z","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}"#.utf8)
        let transport = SettingsFixtureTransport([
            .init(data: push, statusCode: 201),
            .init(data: Data(), statusCode: 204)
        ])
        let api = makeAPI(transport: transport, signedIn: true)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        let context = await api.sessionContext()
        let values = SettingsFixtureValues()
        let service = PushDeviceService(api: api, storage: values)
        let device = try await service.register(expoToken: token, language: .spanish,
                                                accountID: "owner", generation: context.generation)
        XCTAssertEqual(device.id, "24e3e914-355a-4d27-bd68-162f356a94e9")
        XCTAssertEqual(try values.read(key: "owner"), "24e3e914-355a-4d27-bd68-162f356a94e9")
        try await service.unregisterBeforeSignOut(accountID: "owner", generation: context.generation)
        XCTAssertNil(try values.read(key: "owner"))
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/me/push-devices", "/me/push-devices/24e3e914-355a-4d27-bd68-162f356a94e9"])
        let registration = try XCTUnwrap(requests[0].httpBody)
        let json = try XCTUnwrap(JSONSerialization.jsonObject(with: registration) as? [String: String])
        XCTAssertEqual(json, ["token": token.value, "platform": "ios", "locale": "es"])
    }

    func testAssistantRequestAndAccountMutationsRejectStaleAccount() async throws {
        let transport = SettingsFixtureTransport([])
        let api = makeAPI(transport: transport, signedIn: true)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        let context = await api.sessionContext()
        await api.setLocale("es")
        let body = Data(#"{"messages":[]}"#.utf8)
        let request = try await api.assistantRequest(body: body, accountID: "owner", expectedGeneration: context.generation)
        XCTAssertEqual(request.url?.path, "/assistant/chat")
        XCTAssertEqual(request.httpMethod, "POST")
        XCTAssertEqual(request.httpBody, body)
        XCTAssertEqual(request.value(forHTTPHeaderField: "Accept"), "text/event-stream")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Accept-Language"), "es")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Cookie"), "better-auth.session_token=\(fixtureSignedSessionCookie("fixture"))")
        XCTAssertFalse(request.httpShouldHandleCookies)
        do {
            _ = try await api.assistantRequest(body: body, accountID: "other", expectedGeneration: context.generation)
            XCTFail("Cross-account assistant request")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 401) }
        do {
            _ = try await auth.updateName("Name", accountID: "other", expectedGeneration: context.generation)
            XCTFail("Cross-account profile update")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 401) }
        do {
            try await auth.deleteAccount(confirmation: "EXCLUIR", accountID: "owner", expectedGeneration: context.generation &+ 1)
            XCTFail("Stale account delete")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 401) }
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    private func makeAPI(transport: SettingsFixtureTransport, signedIn: Bool = false) -> APIClient {
        let timestamp = "2026-01-01T00:00:00Z"
        let user = AuthUser(id: "owner", name: "Ana", email: "ana@example.org", emailVerified: true,
                            createdAt: timestamp, updatedAt: timestamp)
        let details = AuthSessionDetails(id: "session", userId: "owner", expiresAt: "2099-12-31T00:00:00Z",
                                         token: "fixture", createdAt: timestamp, updatedAt: timestamp)
        let state = StoredAuthState(session: AuthSession(user: user, session: details),
                                    cookies: [SessionCookie(name: "better-auth.session_token", value: fixtureSignedSessionCookie(details.token))],
                                    origin: "https://fixture.example")
        return APIClient(config: .init(baseURL: URL(string: "https://fixture.example")!),
                         transport: transport, sessionStore: SettingsFixtureSession(signedIn ? state : nil))
    }
}

private actor SettingsFixtureTransport: HTTPTransport {
    private(set) var requests: [URLRequest] = []
    private var responses: [HTTPResponse]

    init(_ responses: [HTTPResponse]) { self.responses = responses }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw URLError(.badServerResponse) }
        return responses.removeFirst()
    }
}

private final class SettingsFixtureSession: SessionStore, @unchecked Sendable {
    private var value: StoredAuthState?
    private let lock = NSLock()

    init(_ value: StoredAuthState?) { self.value = value }

    func load() throws -> StoredAuthState? { lock.withLock { value } }
    func save(_ state: StoredAuthState) throws { lock.withLock { value = state } }
    func clear() throws { lock.withLock { value = nil } }
}

private final class SettingsFixtureValues: SecureValueStore, @unchecked Sendable {
    private var values: [String: String] = [:]
    private let lock = NSLock()

    func read(key: String) throws -> String? { lock.withLock { values[key] } }
    func write(_ value: String, key: String) throws { lock.withLock { values[key] = value } }
    func remove(key: String) throws { lock.withLock { _ = values.removeValue(forKey: key) } }
}
