import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class ExpoPushCompatibilityTests: XCTestCase {
    private let team = "ABC1234567"
    private let firstID = "24e3e914-355a-4d27-bd68-162f356a94e9"
    private let secondID = "e70626df-e939-49ce-a556-bfebdcc33091"
    private let legacyID = "b31aede5-3df9-4b86-9c17-53a0adf967f8"
    private let installID = UUID(uuidString: "81a373c5-3f1a-4f36-a267-fc92d1233a24")!

    func testCompatibilityRequiresExplicitDeviceAndMatchingProfile() throws {
        let profile = try makeProfile(environment: .development)
        XCTAssertNil(compatibility(enabled: false, profile: profile, environment: .development))
        XCTAssertNil(compatibility(physicalDevice: false, profile: profile, environment: .development))
        XCTAssertNil(compatibility(appID: "com.example.other", profile: profile, environment: .development))
        XCTAssertNil(compatibility(projectID: UUID().uuidString, profile: profile, environment: .development))
        XCTAssertNil(compatibility(profile: profile, environment: .production))
        XCTAssertNil(compatibility(profile: nil, environment: .development, storeVerified: true))
        XCTAssertNil(compatibility(profile: nil, environment: .production))
        XCTAssertNil(compatibility(profile: try makeProfile(environment: .development, team: "XYZ1234567"), environment: .development))
        XCTAssertNil(compatibility(profile: try makeProfile(environment: .development, expires: Date(timeIntervalSince1970: 0)), environment: .development))
        XCTAssertNotNil(compatibility(profile: profile, environment: .development))
        XCTAssertNotNil(compatibility(profile: nil, environment: .production, storeVerified: true))
    }

    func testBrokerBuildsExactNativeAPNSRequestWithoutAuthenticationOrNetwork() async throws {
        let config = try XCTUnwrap(compatibility(profile: makeProfile(environment: .development), environment: .development))
        let response = HTTPResponse(data: Data(#"{"data":{"expoPushToken":"ExpoPushToken[fixture-a]"}}"#.utf8), statusCode: 200)
        let transport = PushWaveFixtureTransport([response])
        let broker = ExpoPushTokenBroker(compatibility: config, transport: transport)
        let token = try await broker.issue(nativeToken: Data([0x00, 0xab, 0xff]), installationID: installID)
        XCTAssertEqual(token.value, "ExpoPushToken[fixture-a]")
        let requests = await transport.requests
        XCTAssertEqual(requests.count, 1)
        let request = try XCTUnwrap(requests.first)
        XCTAssertEqual(request.url?.absoluteString, "https://exp.host/--/api/v2/push/getExpoPushToken")
        XCTAssertEqual(request.httpMethod, "POST")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Content-Type"), "application/json")
        XCTAssertNil(request.value(forHTTPHeaderField: "Cookie"))
        XCTAssertNil(request.value(forHTTPHeaderField: "Authorization"))
        XCTAssertFalse(request.httpShouldHandleCookies)
        let data = try XCTUnwrap(request.httpBody)
        let body = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
        XCTAssertEqual(Set(body.keys), ["type", "deviceId", "development", "appId", "deviceToken", "projectId"])
        XCTAssertEqual(body["type"] as? String, "apns")
        XCTAssertEqual(body["deviceId"] as? String, installID.uuidString.lowercased())
        XCTAssertEqual(body["development"] as? Bool, true)
        XCTAssertEqual(body["appId"] as? String, "com.ondeta")
        XCTAssertEqual(body["projectId"] as? String, "8bbad51b-65e6-4f3f-9212-019d0e81a167")
        XCTAssertEqual(body["deviceToken"] as? String, "00abff")
    }

    func testBrokerRejectsUnwrappedTokenAndHTTPFailure() async throws {
        let config = try XCTUnwrap(compatibility(environment: .production, storeVerified: true))
        let transport = PushWaveFixtureTransport([
            .init(data: Data(#"{"data":{"expoPushToken":"aabbcc"}}"#.utf8), statusCode: 200),
            .init(data: Data("private response must not be exposed".utf8), statusCode: 503)
        ])
        let broker = ExpoPushTokenBroker(compatibility: config, transport: transport)
        do {
            _ = try await broker.issue(nativeToken: Data([1]), installationID: installID)
            XCTFail("Raw token must not be returned as an Expo token")
        } catch let error as PushCompatibilityError { XCTAssertEqual(error, .invalidBrokerResponse) }
        do {
            _ = try await broker.issue(nativeToken: Data([2]), installationID: installID)
            XCTFail("Non-success response must fail")
        } catch let error as PushCompatibilityError { XCTAssertEqual(error, .brokerRejected(status: 503)) }
        let requests = await transport.requests
        let bytes = try XCTUnwrap(requests.last?.httpBody)
        let body = try XCTUnwrap(JSONSerialization.jsonObject(with: bytes) as? [String: Any])
        XCTAssertEqual(body["development"] as? Bool, false)
    }

    func testRotationLanguageDedupAndRevokeLegacyRegistration() async throws {
        let transport = PushWaveFixtureTransport([
            registered(id: firstID, token: "ExpoPushToken[fixture-a]"),
            removed(),
            registered(id: firstID, token: "ExpoPushToken[fixture-a]"),
            registered(id: secondID, token: "ExpoPushToken[fixture-b]"),
            removed(),
            removed()
        ])
        let (api, scope) = try await authenticatedAPI(transport: transport)
        let broker = PushWaveBroker()
        let owner = PushWaveValues()
        let devices = PushWaveValues()
        let coordinator = coordinator(api: api, broker: broker, owner: owner, devices: devices, legacyID: legacyID)
        let first = try await coordinator.synchronize(nativeToken: Data([1]), scope: scope, language: .portuguese)
        XCTAssertEqual(first.deviceID, firstID)
        let cached = try await coordinator.synchronize(nativeToken: Data([1]), scope: scope, language: .portuguese)
        XCTAssertEqual(cached, first)
        _ = try await coordinator.synchronize(nativeToken: Data([1]), scope: scope, language: .english)
        let rotated = try await coordinator.synchronize(nativeToken: Data([2]), scope: scope, language: .english)
        XCTAssertEqual(rotated.deviceID, secondID)
        XCTAssertEqual(try devices.read(key: "owner"), secondID)
        try await coordinator.revokeBeforeSignOut(scope: scope)
        XCTAssertNil(try devices.read(key: "owner"))
        XCTAssertNil(try owner.read(key: "active-registration-owner"))
        let requests = await transport.requests
        XCTAssertEqual(requests.map(\.httpMethod), ["POST", "DELETE", "POST", "POST", "DELETE", "DELETE"])
        XCTAssertEqual(requests.compactMap { $0.url?.path }, [
            "/me/push-devices", "/me/push-devices/\(legacyID)", "/me/push-devices",
            "/me/push-devices", "/me/push-devices/\(firstID)", "/me/push-devices/\(secondID)"
        ])
        let registrations = try requests.filter { $0.httpMethod == "POST" }.map { request in
            try XCTUnwrap(JSONSerialization.jsonObject(with: XCTUnwrap(request.httpBody)) as? [String: String])
        }
        XCTAssertEqual(registrations.compactMap { $0["token"] }, ["ExpoPushToken[fixture-a]", "ExpoPushToken[fixture-a]", "ExpoPushToken[fixture-b]"])
        XCTAssertEqual(registrations.compactMap { $0["locale"] }, ["pt-BR", "en", "en"])
        let calls = await broker.calls
        XCTAssertEqual(calls, [Data([1]), Data([1]), Data([2])])
    }

    func testFailedRevocationPersistsOwnerAndBlocksOtherAccount() async throws {
        let transport = PushWaveFixtureTransport([
            registered(id: firstID, token: "ExpoPushToken[fixture-a]"),
            .init(data: Data(), statusCode: 503)
        ])
        let (api, scope) = try await authenticatedAPI(transport: transport)
        let broker = PushWaveBroker()
        let owner = PushWaveValues()
        let devices = PushWaveValues()
        let coordinator = coordinator(api: api, broker: broker, owner: owner, devices: devices)
        _ = try await coordinator.synchronize(nativeToken: Data([1]), scope: scope, language: .portuguese)
        do {
            try await coordinator.revokeBeforeSignOut(scope: scope)
            XCTFail("Failed removal cannot be reported as success")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 503) }
        XCTAssertEqual(try owner.read(key: "active-registration-owner"), "owner")
        XCTAssertEqual(try devices.read(key: "owner"), firstID)
        let nextTransport = PushWaveFixtureTransport([])
        let (newAPI, newScope) = try await authenticatedAPI(transport: nextTransport, accountID: "other")
        let newBroker = PushWaveBroker()
        let restarted = self.coordinator(api: newAPI, broker: newBroker, owner: owner, devices: devices)
        do {
            _ = try await restarted.synchronize(nativeToken: Data([1]), scope: newScope, language: .english)
            XCTFail("A new account must not register an unrevoked device")
        } catch let error as PushCompatibilityError { XCTAssertEqual(error, .priorAccountUnrevoked) }
        let requests = await nextTransport.requests
        let calls = await newBroker.calls
        XCTAssertTrue(requests.isEmpty)
        XCTAssertTrue(calls.isEmpty)
    }

    func testUnknownRegistrationOutcomeIsNotAutomaticallyReplayedOrDeclaredRevoked() async throws {
        let transport = PushWaveFixtureTransport([])
        let (api, scope) = try await authenticatedAPI(transport: transport)
        let broker = PushWaveBroker()
        let owner = PushWaveValues()
        let devices = PushWaveValues()
        let coordinator = coordinator(api: api, broker: broker, owner: owner, devices: devices)
        for _ in 0..<2 {
            do {
                _ = try await coordinator.synchronize(nativeToken: Data([1]), scope: scope, language: .english)
                XCTFail("Unconfirmed registration must fail closed")
            } catch let error as PushCompatibilityError { XCTAssertEqual(error, .registrationUncertain) }
        }
        do {
            try await coordinator.revokeBeforeSignOut(scope: scope)
            XCTFail("Unknown registration cannot be declared revoked")
        } catch let error as PushCompatibilityError { XCTAssertEqual(error, .registrationUncertain) }
        XCTAssertEqual(try owner.read(key: "active-registration-owner"), "owner")
        let requests = await transport.requests
        let calls = await broker.calls
        XCTAssertEqual(requests.count, 1)
        XCTAssertEqual(calls.count, 1)
    }

    func testStaleGenerationCannotReachBroker() async throws {
        let transport = PushWaveFixtureTransport([])
        let (api, scope) = try await authenticatedAPI(transport: transport)
        let broker = PushWaveBroker()
        let coordinator = coordinator(api: api, broker: broker, owner: PushWaveValues(), devices: PushWaveValues())
        do {
            _ = try await coordinator.synchronize(nativeToken: Data([1]),
                scope: .init(accountID: scope.accountID, generation: scope.generation &+ 1), language: .portuguese)
            XCTFail("Stale session should be rejected")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 401) }
        let calls = await broker.calls
        let requests = await transport.requests
        XCTAssertTrue(calls.isEmpty)
        XCTAssertTrue(requests.isEmpty)
    }

    private func compatibility(enabled: Bool = true, physicalDevice: Bool = true,
                               appID: String = ExpoPushCompatibility.cubbiApplicationID,
                               projectID: String = ExpoPushCompatibility.cubbiProjectID,
                               profile: Data? = nil, environment: APNSServiceEnvironment,
                               storeVerified: Bool = false) -> ExpoPushCompatibility? {
        .init(explicitlyEnabled: enabled, physicalDevice: physicalDevice,
              applicationID: appID, projectID: projectID, signingTeamID: team,
              environment: environment, embeddedProfile: profile,
              verifiedProductionStoreArchive: storeVerified)
    }

    private func makeProfile(environment: APNSServiceEnvironment, team: String? = nil,
                             expires: Date = Date(timeIntervalSince1970: 4_000_000_000)) throws -> Data {
        let identifier = team ?? self.team
        let plist: [String: Any] = [
            "TeamIdentifier": [identifier],
            "ExpirationDate": expires,
            "Entitlements": [
                "aps-environment": environment.rawValue,
                "application-identifier": "\(identifier).com.ondeta",
                "com.apple.developer.team-identifier": identifier
            ]
        ]
        let xml = try PropertyListSerialization.data(fromPropertyList: plist, format: .xml, options: 0)
        return Data([0x00, 0x01]) + xml + Data([0x00, 0x02])
    }

    private func authenticatedAPI(transport: PushWaveFixtureTransport,
                                  accountID: String = "owner") async throws -> (APIClient, PushAccountScope) {
        let timestamp = "2026-01-01T00:00:00Z"
        let user = AuthUser(id: accountID, name: "Ana", email: "fixture@example.org",
                            emailVerified: true, createdAt: timestamp, updatedAt: timestamp)
        let details = AuthSessionDetails(id: "session", userId: accountID, expiresAt: "2099-12-31T00:00:00Z",
                                         token: "fixture", createdAt: timestamp, updatedAt: timestamp)
        let stored = StoredAuthState(session: .init(user: user, session: details),
                                     cookies: [.init(name: "better-auth.session_token", value: fixtureSignedSessionCookie(details.token))],
                                     origin: "https://fixture.example")
        let api = APIClient(config: .init(baseURL: URL(string: "https://fixture.example")!), transport: transport,
                            sessionStore: PushWaveSession(stored))
        _ = try await AuthService(api: api).restoreSession()
        let context = await api.sessionContext()
        return (api, .init(accountID: accountID, generation: context.generation))
    }

    private func coordinator(api: APIClient, broker: PushWaveBroker, owner: PushWaveValues,
                             devices: PushWaveValues, legacyID: String? = nil) -> ExpoPushRegistrationCoordinator {
        .init(api: api, broker: broker, identity: PushWaveIdentity(id: installID),
              legacy: PushWaveLegacy(device: legacyID), ownerStorage: owner, deviceStorage: devices)
    }

    private func registered(id: String, token: String) -> HTTPResponse {
        let json = """
        {"id":"\(id)","token":"\(token)","platform":"ios","active":true,"lastSeenAt":"2026-01-01T00:00:00Z","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z"}
        """
        return .init(data: Data(json.utf8), statusCode: 201)
    }

    private func removed() -> HTTPResponse { .init(data: Data(), statusCode: 204) }
}

private struct PushWaveIdentity: ExpoInstallationIdentityProviding {
    let id: UUID
    func installationID() throws -> UUID { id }
}

private struct PushWaveLegacy: LegacyExpoPushRegistrationReading {
    let device: String?
    func deviceID(accountID: String) throws -> String? { device }
}

private actor PushWaveBroker: ExpoPushTokenIssuing {
    private(set) var calls: [Data] = []
    func issue(nativeToken: Data, installationID: UUID) async throws -> ExpoPushToken {
        calls.append(nativeToken)
        let value = nativeToken == Data([1]) ? "ExpoPushToken[fixture-a]" : "ExpoPushToken[fixture-b]"
        return ExpoPushToken(value)!
    }
}

private actor PushWaveFixtureTransport: HTTPTransport {
    private var responses: [HTTPResponse]
    private(set) var requests: [URLRequest] = []
    init(_ responses: [HTTPResponse]) { self.responses = responses }
    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw URLError(.networkConnectionLost) }
        return responses.removeFirst()
    }
}

private final class PushWaveValues: SecureValueStore, @unchecked Sendable {
    private var values: [String: String] = [:]
    private let lock = NSLock()
    func read(key: String) throws -> String? { lock.withLock { values[key] } }
    func write(_ value: String, key: String) throws { lock.withLock { values[key] = value } }
    func remove(key: String) throws { lock.withLock { _ = values.removeValue(forKey: key) } }
}

private final class PushWaveSession: SessionStore, @unchecked Sendable {
    private var stored: StoredAuthState?
    private let lock = NSLock()
    init(_ stored: StoredAuthState?) { self.stored = stored }
    func load() throws -> StoredAuthState? { lock.withLock { stored } }
    func save(_ state: StoredAuthState) throws { lock.withLock { stored = state } }
    func clear() throws { lock.withLock { stored = nil } }
}
