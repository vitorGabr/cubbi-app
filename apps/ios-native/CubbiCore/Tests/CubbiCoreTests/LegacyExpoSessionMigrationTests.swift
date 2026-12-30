import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class LegacyExpoSessionMigrationTests: XCTestCase {
    private let production = URL(string: "https://api.cubbi.site")!
    private let team = "ABC1234567"
    private let cookieName = "__Secure-better-auth.session_token"
    private let fixtureToken = "fixture-session-token"

    func testConfigurationRequiresPriorProductionOriginAndSigningProof() throws {
        XCTAssertNil(configuration(enabled: false))
        XCTAssertNil(configuration(previousVerified: false))
        XCTAssertNil(configuration(physicalDevice: false))
        XCTAssertNil(configuration(applicationID: "com.example.other"))
        XCTAssertNil(configuration(previousOrigin: "https://preview.example.org"))
        XCTAssertNil(configuration(nativeBaseURL: URL(string: "https://api.cubbi.site/other")))
        XCTAssertNil(configuration(storeArchiveVerified: false))
        XCTAssertNil(configuration(profile: try profile(team: "XYZ1234567")))
        XCTAssertNotNil(configuration(profile: try profile(team: team), storeArchiveVerified: false))
        XCTAssertNotNil(configuration())
    }

    func testLegacyChunkSlotsAndReadOnlyAuthority() throws {
        let cached = makeSession()
        let sessionText = try sessionJSON(cached)
        let cookieText = try cookiesJSON()
        let sessionParts = split(sessionText)
        let cookieParts = split(cookieText)
        let reader = LegacyFixtureReader([
            "onde-ta_session_data": "\u{0001}ba-chunks:2",
            "onde-ta_session_data.0": sessionParts[0],
            "onde-ta_session_data.1": sessionParts[1],
            "onde-ta_cookie": "\u{0001}ba-chunks:2:1:2",
            "onde-ta_cookie.1.0": "incomplete-current-slot",
            "onde-ta_cookie.0.0": cookieParts[0],
            "onde-ta_cookie.0.1": cookieParts[1],
            "onde-ta.query-cache-owner": "owner"
        ])
        let migration = try migration(reader)
        let candidate = try XCTUnwrap(migration.candidate(baseURL: production))
        XCTAssertEqual(candidate.session, cached)
        XCTAssertEqual(candidate.origin, "https://api.cubbi.site")
        XCTAssertEqual(candidate.cookies.count, 1)
        XCTAssertEqual(candidate.cookies.first?.name, cookieName)
        XCTAssertEqual(candidate.cookies.first?.value, signedFixtureCookie())
        XCTAssertEqual(reader.keys, [
            "onde-ta_session_data", "onde-ta_session_data.0", "onde-ta_session_data.1",
            "onde-ta_cookie", "onde-ta_cookie.1.0", "onde-ta_cookie.1.1", "onde-ta_cookie.0.0",
            "onde-ta_cookie.0.1", "onde-ta.query-cache-owner"
        ])
    }

    func testRejectsExpiredMixedOwnerWrongTokenAndConflictingCookies() throws {
        let scenarios = [
            try values(session: makeSession(expires: "2000-01-01T00:00:00Z")),
            try values(owner: "another-user"),
            try values(owner: ""),
            try values(cookie: "wrong-token." + signature()),
            try values(cookie: fixtureToken + ".not-a-valid-signature"),
            try values(cookieExpiry: "2000-01-01T00:00:00Z"),
            try values(includePlainToken: true)
        ]
        for state in scenarios {
            let migration = try migration(LegacyFixtureReader(state))
            XCTAssertNil(try migration.candidate(baseURL: production))
        }
        let wrongOrigin = try migration(LegacyFixtureReader(values()))
        XCTAssertNil(try wrongOrigin.candidate(baseURL: URL(string: "https://preview.example.org")!))
    }

    func testOnlineSameUserMigrationActivatesAuthoritativeSessionAndPersistsOnlyNativeState() async throws {
        let reader = LegacyFixtureReader(try values())
        let migration = try migration(reader)
        let authoritative = makeSession(name: "Validated name")
        let transport = LegacyFixtureTransport([
            .init(data: Data(try sessionJSON(authoritative).utf8), statusCode: 200)
        ])
        let store = LegacyFixtureSessionStore()
        let api = makeAPI(transport: transport, store: store, migration: migration)
        let initial = await api.currentSession()
        XCTAssertNil(initial)
        let restored = try await AuthService(api: api).restoreSession()
        XCTAssertEqual(restored, authoritative)
        XCTAssertEqual(try store.load()?.origin, "https://api.cubbi.site")
        XCTAssertEqual(try store.load()?.session, authoritative)
        XCTAssertTrue(store.claimed)
        let requests = await transport.requests
        XCTAssertEqual(requests.count, 1)
        let request = try XCTUnwrap(requests.first)
        XCTAssertEqual(request.httpMethod, "GET")
        XCTAssertEqual(request.url?.absoluteString, "https://api.cubbi.site/api/auth/get-session?disableCookieCache=true")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Cookie"), cookieName + "=" + signedFixtureCookie())
        XCTAssertEqual(request.value(forHTTPHeaderField: "x-skip-oauth-proxy"), "true")
        XCTAssertNil(request.value(forHTTPHeaderField: "Authorization"))
        let previousReads = reader.keys
        let nextAPI = makeAPI(transport: transport, store: store, migration: migration)
        let next = try await AuthService(api: nextAPI).restoreSession()
        XCTAssertEqual(next, authoritative)
        XCTAssertEqual(reader.keys, previousReads)
        let allRequests = await transport.requests
        XCTAssertEqual(allRequests.count, 1)
    }

    func testServerMismatchOrOfflineDoesNotActivateOrRetryLegacyData() async throws {
        let mismatchedResponses: [[HTTPResponse]] = [
            [.init(data: Data(try sessionJSON(makeSession(owner: "another", sessionID: "other-session")).utf8), statusCode: 200)],
            [.init(data: Data(try sessionJSON(makeSession(sessionID: "different-session")).utf8), statusCode: 200)],
            [.init(data: Data(try sessionJSON(makeSession(token: "different-token")).utf8), statusCode: 200)],
            [.init(data: Data("null".utf8), statusCode: 200)],
            [.init(data: Data("{}".utf8), statusCode: 401)],
            []
        ]
        for responses in mismatchedResponses {
            let transport = LegacyFixtureTransport(responses)
            let reader = LegacyFixtureReader(try values())
            let migration = try migration(reader)
            let store = LegacyFixtureSessionStore()
            let api = makeAPI(transport: transport, store: store, migration: migration)
            let restored = try await AuthService(api: api).restoreSession()
            XCTAssertNil(restored)
            XCTAssertTrue(store.claimed)
            XCTAssertNil(try store.load())
            let priorReads = reader.keys
            let restarted = makeAPI(transport: transport, store: store, migration: migration)
            let restoredAgain = try await AuthService(api: restarted).restoreSession()
            XCTAssertNil(restoredAgain)
            XCTAssertEqual(reader.keys, priorReads)
            let sent = await transport.requests
            XCTAssertEqual(sent.count, 1)
        }
    }

    func testNativeLogoutMarkerPreventsAnyLegacyRead() async throws {
        let reader = LegacyFixtureReader(try values())
        let store = LegacyFixtureSessionStore(claimed: true)
        let transport = LegacyFixtureTransport([])
        let api = makeAPI(transport: transport, store: store, migration: try migration(reader))
        let restored = try await AuthService(api: api).restoreSession()
        XCTAssertNil(restored)
        XCTAssertTrue(reader.keys.isEmpty)
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    func testLogoutWhileRevalidationInFlightCannotReviveSession() async throws {
        let reader = LegacyFixtureReader(try values())
        let store = LegacyFixtureSessionStore()
        let transport = LegacyDelayedTransport()
        let api = makeAPI(transport: transport, store: store, migration: try migration(reader))
        let auth = AuthService(api: api)
        let restoring = Task { try await auth.restoreSession() }
        await transport.waitForRequest()
        try await auth.signOut()
        await transport.finish(.init(data: Data(try sessionJSON(makeSession()).utf8), statusCode: 200))
        let result = try await restoring.value
        XCTAssertNil(result)
        XCTAssertNil(try store.load())
        let current = await auth.session()
        XCTAssertNil(current)
    }

    func testSeparateNativeLogoutClosesPersistentClaimBeforeCommit() async throws {
        let reader = LegacyFixtureReader(try values())
        let store = LegacyFixtureSessionStore()
        let transport = LegacyDelayedTransport()
        let legacyAPI = makeAPI(transport: transport, store: store, migration: try migration(reader))
        let restoring = Task { try await AuthService(api: legacyAPI).restoreSession() }
        await transport.waitForRequest()
        let otherAPI = APIClient(config: .init(baseURL: production), transport: LegacyFixtureTransport([]),
                                 sessionStore: store)
        try await AuthService(api: otherAPI).signOut()
        await transport.finish(.init(data: Data(try sessionJSON(makeSession()).utf8), statusCode: 200))
        let result = try await restoring.value
        XCTAssertNil(result)
        XCTAssertNil(try store.load())
    }

    private func migration(_ reader: LegacyFixtureReader) throws -> LegacyExpoSessionMigration {
        LegacyExpoSessionMigration(configuration: try XCTUnwrap(configuration()), reader: reader)
    }

    private func configuration(enabled: Bool = true, previousVerified: Bool = true, physicalDevice: Bool = true,
                               applicationID: String = "com.ondeta", previousOrigin: String = "https://api.cubbi.site",
                               nativeBaseURL: URL? = nil, profile: Data? = nil,
                               storeArchiveVerified: Bool = true) -> LegacyExpoMigrationConfiguration? {
        .init(explicitlyEnabled: enabled, previousInstallationOriginVerified: previousVerified,
              physicalDevice: physicalDevice, applicationID: applicationID,
              signingTeamID: team, previousOrigin: previousOrigin, nativeBaseURL: nativeBaseURL ?? production,
              embeddedProfile: profile, verifiedProductionStoreArchive: storeArchiveVerified)
    }

    private func profile(team: String) throws -> Data {
        let plist: [String: Any] = [
            "TeamIdentifier": [team],
            "ExpirationDate": Date(timeIntervalSince1970: 4_000_000_000),
            "Entitlements": [
                "application-identifier": "\(team).com.ondeta",
                "com.apple.developer.team-identifier": team
            ]
        ]
        return Data([0]) + (try PropertyListSerialization.data(fromPropertyList: plist, format: .xml, options: 0)) + Data([0])
    }

    private func makeSession(owner: String = "owner", sessionID: String = "fixture-session-id",
                             token: String? = nil, expires: String = "2099-12-31T00:00:00Z",
                             name: String = "Cached name") -> AuthSession {
        let timestamp = "2026-01-01T00:00:00Z"
        return .init(user: .init(id: owner, name: name, email: "fixture@example.org", emailVerified: true,
                                createdAt: timestamp, updatedAt: timestamp),
                     session: .init(id: sessionID, userId: owner, expiresAt: expires, token: token ?? fixtureToken,
                                    createdAt: timestamp, updatedAt: timestamp))
    }

    private func signature() -> String { Data(repeating: 1, count: 32).base64EncodedString() }
    private func signedFixtureCookie() -> String { fixtureToken + "." + signature() }

    private func sessionJSON(_ session: AuthSession) throws -> String {
        String(decoding: try JSONEncoder().encode(session), as: UTF8.self)
    }

    private func cookiesJSON(cookie: String? = nil, expires: String = "2099-12-31T00:00:00Z",
                             includePlainToken: Bool = false) throws -> String {
        var map = [
            cookieName: ["value": cookie ?? signedFixtureCookie(), "expires": expires]
        ]
        if includePlainToken {
            map["better-auth.session_token"] = ["value": "old", "expires": expires]
        }
        return String(decoding: try JSONSerialization.data(withJSONObject: map), as: UTF8.self)
    }

    private func values(session: AuthSession? = nil, owner: String = "owner", cookie: String? = nil,
                        cookieExpiry: String = "2099-12-31T00:00:00Z", includePlainToken: Bool = false) throws -> [String: String] {
        [
            "onde-ta_session_data": try sessionJSON(session ?? makeSession()),
            "onde-ta_cookie": try cookiesJSON(cookie: cookie, expires: cookieExpiry, includePlainToken: includePlainToken),
            "onde-ta.query-cache-owner": owner
        ]
    }

    private func split(_ text: String) -> [String] {
        let index = text.index(text.startIndex, offsetBy: text.count / 2)
        return [String(text[..<index]), String(text[index...])]
    }

    private func makeAPI(transport: any HTTPTransport, store: LegacyFixtureSessionStore,
                         migration: LegacyExpoSessionMigration) -> APIClient {
        APIClient(config: .init(baseURL: production), transport: transport,
                  sessionStore: store, legacyMigration: migration)
    }
}

private final class LegacyFixtureReader: LegacyExpoSecureValueReading, @unchecked Sendable {
    private let data: [String: String]
    private var accessed: [String] = []
    private let lock = NSLock()
    init(_ data: [String: String]) { self.data = data }
    var keys: [String] { lock.withLock { accessed } }
    func read(key: String) throws -> String? {
        lock.withLock {
            accessed.append(key)
            return data[key]
        }
    }
}

private final class LegacyFixtureSessionStore: SessionStore, LegacySessionImportAdmission, @unchecked Sendable {
    private var sealed: Bool
    private var value: StoredAuthState?
    private var admission: UUID?
    private let lock = NSLock()
    init(claimed: Bool = false) { sealed = claimed }
    var claimed: Bool { lock.withLock { sealed } }
    func claimLegacySessionImport() throws -> UUID? {
        lock.withLock {
            guard !sealed, value == nil else { return nil }
            sealed = true
            let id = UUID()
            admission = id
            return id
        }
    }
    func commitLegacySessionImport(_ state: StoredAuthState, claim: UUID) throws -> Bool {
        lock.withLock {
            guard admission == claim, value == nil else { return false }
            admission = nil
            value = state
            return true
        }
    }
    func load() throws -> StoredAuthState? { lock.withLock { value } }
    func save(_ state: StoredAuthState) throws { lock.withLock { sealed = true; admission = nil; value = state } }
    func clear() throws { lock.withLock { sealed = true; admission = nil; value = nil } }
}

private actor LegacyFixtureTransport: HTTPTransport {
    private var responses: [HTTPResponse]
    private(set) var requests: [URLRequest] = []
    init(_ responses: [HTTPResponse]) { self.responses = responses }
    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw URLError(.notConnectedToInternet) }
        return responses.removeFirst()
    }
}

private actor LegacyDelayedTransport: HTTPTransport {
    private var started: CheckedContinuation<Void, Never>?
    private var response: CheckedContinuation<HTTPResponse, Never>?
    private var received = false

    func waitForRequest() async {
        if received { return }
        await withCheckedContinuation { started = $0 }
    }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        received = true
        started?.resume()
        started = nil
        return await withCheckedContinuation { response = $0 }
    }

    func finish(_ value: HTTPResponse) { response?.resume(returning: value); response = nil }
}
