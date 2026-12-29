import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
import XCTest
@testable import CubbiCore

@MainActor
final class AuthIntegrationTests: XCTestCase {
    func testOTPAndSameAccountRecoveryDoesNotRotateGeneration() async throws {
        let valid = makeSession()
        let transport = ScriptedAuthTransport([
            response(200, "{}"),
            response(200, "{}", cookie: "first"),
            response(200, try payload(valid)),
            response(401, #"{"code":"unauthorized","message":"Unauthorized"}"#),
            response(200, try payload(valid), cookie: "renewed"),
            response(200, #"[1,2]"#)
        ])
        let store = AuthFixtureStore()
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        try await auth.requestOTP(email: "  USER@example.org  ")
        let session = try await auth.verifyOTP(email: "USER@example.org", code: "123456")
        XCTAssertEqual(session.user.id, "owner")
        let generation = await api.sessionGeneration
        let result: [Int] = try await api.request(.get, path: "/nodes/roots", expectedGeneration: generation)
        XCTAssertEqual(result, [1, 2])
        let requests = await transport.requests
        XCTAssertEqual(requests[0].url?.path, "/api/auth/email-otp/send-verification-otp")
        let otp = try XCTUnwrap(requests[0].httpBody)
        let fields = try XCTUnwrap(JSONSerialization.jsonObject(with: otp) as? [String: String])
        XCTAssertEqual(fields, ["email": "user@example.org", "type": "sign-in"])
        XCTAssertEqual(requests[1].url?.path, "/api/auth/sign-in/email-otp")
        XCTAssertEqual(requests[2].url?.query, "disableCookieCache=true")
        XCTAssertEqual(requests[3].value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding, "better-auth.session_token=\(signedCookie("first"))")
        XCTAssertEqual(requests[5].value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding, "better-auth.session_token=\(signedCookie("renewed"))")
        XCTAssertEqual(requests[5].value(forHTTPHeaderField: "Accept-Language"), "pt-BR")
        XCTAssertEqual(requests[5].value(forHTTPHeaderField: "X-Timezone"), "America/Sao_Paulo")
        XCTAssertEqual(requests[5].value(forHTTPHeaderField: "Authorization"), nil)
        let persisted = try store.load()
        XCTAssertEqual(persisted?.session.user.id, "owner")
        XCTAssertEqual(persisted?.cookies.last?.value.removingPercentEncoding, signedCookie("renewed"))
        let finalGeneration = await api.sessionGeneration
        XCTAssertEqual(finalGeneration, generation)
    }

    func testNoRetryOfAmbiguousWriteAndNoCrossAccountRetry() async throws {
        let valid = makeSession()
        let other = makeSession(user: "other")
        let store = AuthFixtureStore(state: makeStored(valid))
        let transport = ScriptedAuthTransport([
            response(401, #"{"code":"unauthorized","message":"Unauthorized"}"#),
            response(200, try payload(valid), cookie: "cached"),
            response(401, #"{"code":"unauthorized","message":"Unauthorized"}"#),
            response(200, try payload(other), cookie: "other")
        ])
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        let restored = try await auth.restoreSession()
        XCTAssertEqual(restored, valid)
        do {
            try await api.requestVoid(.post, path: "/nodes", body: ["title": "Keys"])
            XCTFail("Write must not be retried")
        } catch let error as APIError {
            XCTAssertEqual(error.statusCode, 401)
        }
        let firstRequests = await transport.requests
        XCTAssertEqual(firstRequests.count, 2)
        XCTAssertEqual(firstRequests.map(\.httpMethod), ["POST", "GET"])
        do {
            let _: [Int] = try await api.request(.get, path: "/nodes/roots")
            XCTFail("Different user must not receive retried request")
        } catch let error as APIError {
            XCTAssertEqual(error.statusCode, 401)
        }
        let requests = await transport.requests
        XCTAssertEqual(requests.count, 4)
        let current = await auth.session()
        XCTAssertNil(current)
        XCTAssertNil(try store.load())
    }

    func testGoogleUsesExpoProxyAndTrustedCookieCallback() async throws {
        let valid = makeSession()
        let transport = ScriptedAuthTransport([
            response(200, #"{"redirect":true,"url":"https://accounts.google.com/o/oauth2/auth?state=123"}"#,
                     headers: ["Set-Cookie": "better-auth.oauth_state=signed-state; Path=/; Secure"]),
            response(200, try payload(valid))
        ])
        let auth = AuthService(api: makeAPI(transport: transport))
        let request = try await auth.beginGoogleSignIn()
        XCTAssertEqual(request.authorizationURL.path, "/api/auth/expo-authorization-proxy")
        let query = URLComponents(url: request.authorizationURL, resolvingAgainstBaseURL: false)?.queryItems
        XCTAssertEqual(query?.first(where: { $0.name == "oauthState" })?.value, "signed-state")
        XCTAssertEqual(query?.first(where: { $0.name == "authorizationURL" })?.value,
                       "https://accounts.google.com/o/oauth2/auth?state=123")
        var callback = try XCTUnwrap(URLComponents(string: "ondetaapp://sign-in"))
        callback.queryItems = [URLQueryItem(name: "cookie", value: "better-auth.session_token=\(wireCookie(signedCookie("google"))); Path=/; Secure")]
        let result = try await auth.completeGoogleSignIn(callbackURL: try XCTUnwrap(callback.url), generation: request.generation)
        XCTAssertEqual(result, valid)
        let requests = await transport.requests
        XCTAssertEqual(requests[0].value(forHTTPHeaderField: "expo-origin"), "ondetaapp://")
        XCTAssertEqual(requests[0].value(forHTTPHeaderField: "x-skip-oauth-proxy"), "true")
        XCTAssertTrue(requests[1].value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding?.contains("better-auth.session_token=\(signedCookie("google"))") == true)
    }

    func testAppleUsesRawNonceAndAuthorizationCode() async throws {
        let transport = ScriptedAuthTransport([
            response(200, "{}", cookie: "apple"),
            response(200, try payload(makeSession()))
        ])
        let api = makeAPI(transport: transport)
        let auth = AuthService(api: api)
        _ = try await auth.signInWithApple(identityToken: "fixture-token", authorizationCode: "fixture-code",
                                           nonce: "fixture-nonce", firstName: "Ana")
        let requests = await transport.requests
        let body = try XCTUnwrap(requests.first?.httpBody)
        let object = try XCTUnwrap(JSONSerialization.jsonObject(with: body) as? [String: Any])
        let idToken = try XCTUnwrap(object["idToken"] as? [String: Any])
        let additionalData = try XCTUnwrap(object["additionalData"] as? [String: String])
        XCTAssertEqual(object["provider"] as? String, "apple")
        XCTAssertEqual(idToken["nonce"] as? String, "fixture-nonce")
        XCTAssertEqual(additionalData["authorizationCode"], "fixture-code")
        XCTAssertNil(requests[0].value(forHTTPHeaderField: "Cookie"))
        XCTAssertNil(requests[0].value(forHTTPHeaderField: "expo-origin"))
    }

    func testUntrustedGoogleCallbackCannotEstablishSession() async throws {
        let transport = ScriptedAuthTransport([
            response(200, #"{"redirect":true,"url":"https://accounts.google.com/o/oauth2/auth?state=123"}"#)
        ])
        let auth = AuthService(api: makeAPI(transport: transport))
        let request = try await auth.beginGoogleSignIn()
        do {
            _ = try await auth.completeGoogleSignIn(
                callbackURL: try XCTUnwrap(URL(string:"https://example.org/sign-in?cookie=bad")),
                generation: request.generation
            )
            XCTFail("Wrong callback scheme must not sign in")
        } catch let error as APIError {
            XCTAssertEqual(error.code, "invalid-oauth-callback")
        }
        let requests = await transport.requests
        XCTAssertEqual(requests.count, 1)
        let current = await auth.session()
        XCTAssertNil(current)
    }

    func testExpiredOrWrongOriginSessionDoesNotRestorePrivateData() async throws {
        let cases = [
            makeStored(makeSession(expires: "2000-01-01T00:00:00Z")),
            StoredAuthState(session: makeSession(), cookies: [SessionCookie(name: "better-auth.session_token", value: "wrong")],
                            origin: "https://unknown.example")
        ]
        for state in cases {
            let store = AuthFixtureStore(state: state)
            let transport = ScriptedAuthTransport([])
            let api = makeAPI(transport: transport, store: store)
            let auth = AuthService(api: api)
            let current = try await auth.restoreSession()
            XCTAssertNil(current)
            XCTAssertNil(try store.load())
            let requests = await transport.requests
            XCTAssertEqual(requests.count, 0)
        }
    }

    func testSignOutInvalidatesLocalStateEvenWhenRemoteFails() async throws {
        let store = AuthFixtureStore(state: makeStored(makeSession()))
        let transport = ScriptedAuthTransport([response(503, "{}")])
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        let oldGeneration = await api.sessionGeneration
        do {
            try await auth.signOut()
            XCTFail("Remote failure must be reported")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 503) }
        let current = await auth.session()
        let newGeneration = await api.sessionGeneration
        XCTAssertNil(current)
        XCTAssertNotEqual(oldGeneration, newGeneration)
        XCTAssertNil(try store.load())
    }

    func testSignOutAttemptsServerRevocationEvenWhenSecureDeletionFails() async throws {
        let store = AuthFixtureStore(state: makeStored(makeSession()), failDeletion: true)
        let transport = ScriptedAuthTransport([response(200, "{}")])
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        do {
            try await auth.signOut()
            XCTFail("Secure deletion failure must be reported")
        } catch is FixtureStorageError {}
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/api/auth/sign-out"])
        XCTAssertEqual(requests.first?.value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding, "better-auth.session_token=\(signedCookie("cached"))")
        let current = await auth.session()
        XCTAssertNil(current)
        let restarted = AuthService(api: makeAPI(transport: transport, store: store))
        let afterRestart = try await restarted.restoreSession()
        XCTAssertNil(afterRestart)
    }

    func testSessionStreamPublishesInvalidationAndOfflineRefreshPreservesSession() async throws {
        let valid = makeSession()
        let transport = ScriptedAuthTransport([
            response(503, "{}"),
            response(401, "{}")
        ])
        let api = makeAPI(transport: transport, store: AuthFixtureStore(state: makeStored(valid)))
        let auth = AuthService(api: api)
        let stream = await auth.sessionChanges()
        var iterator = stream.makeAsyncIterator()
        let initial = await iterator.next()
        guard case .some(nil) = initial else { return XCTFail("Initial signed-out event required") }

        _ = try await auth.restoreSession()
        let restored = await iterator.next()
        XCTAssertEqual(restored ?? nil, valid)

        do {
            _ = try await auth.refreshSession()
            XCTFail("Transient network failure must be reported")
        } catch let error as APIError { XCTAssertEqual(error.statusCode, 503) }
        let preserved = await auth.session()
        XCTAssertEqual(preserved, valid)

        let invalid = try await auth.refreshSession()
        XCTAssertNil(invalid)
        let cleared = await iterator.next()
        guard case .some(nil) = cleared else { return XCTFail("Explicit invalidation event required") }
    }

    func testExpiryClearsStoredSessionWithoutNetworkOrRead() async throws {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let session = makeSession(expires: formatter.string(from: Date().addingTimeInterval(2)))
        let store = AuthFixtureStore(state: makeStored(session))
        let transport = ScriptedAuthTransport([])
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        let restored = try await auth.restoreSession()
        XCTAssertEqual(restored, session)
        let originalGeneration = await api.sessionGeneration
        let changes = await auth.sessionChanges()
        var iterator = changes.makeAsyncIterator()
        let initial = await iterator.next()
        XCTAssertEqual(initial ?? nil, session)
        try await Task.sleep(for: .seconds(2.25))
        guard try store.load() == nil else { return XCTFail("Expiry timer did not clear secure storage") }
        let event = await iterator.next()
        guard case .some(nil) = event else { return XCTFail("Expired session must publish signed-out") }
        let context = await api.sessionContext()
        XCTAssertNil(context.userID)
        XCTAssertNotEqual(context.generation, originalGeneration)
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    func testCombinesCookieHeadersAndHonorsDeletion() throws {
        let url = try XCTUnwrap(URL(string: "https://fixture.example/api/auth/get-session"))
        var jar = CookieJar()
        jar.merge("better-auth.session_token=first; Path=/; Secure, better-auth.oauth_state=state; Expires=Wed, 01 Jan 2098 00:00:00 GMT; Path=/; Secure", url: url)
        XCTAssertTrue(jar.hasSessionToken(for: url))
        XCTAssertEqual(jar.oauthState(for: url), "state")
        jar.merge("better-auth.session_token=deleted; Max-Age=0; Path=/; Secure", url: url)
        XCTAssertFalse(jar.hasSessionToken(for: url))
    }

    func testDeepLinksValidateHostCodeAndEmailFragment() {
        XCTAssertEqual(DeepLink.parse("https://cubbi.site/entrar#email=ana%2Bcasa%40email.com&code=482913"),
                       .emailVerification(email: "ana+casa@email.com", code: "482913"))
        XCTAssertEqual(DeepLink.parse("https://www.cubbi.site/c/aB-12?x=1"), .invite(code: "AB-12"))
        XCTAssertEqual(DeepLink.parse("ondetaapp://c/aB-12"), .invite(code: "AB-12"))
        XCTAssertEqual(DeepLink.parse("/c/abcd"), .invite(code: "ABCD"))
        XCTAssertNil(DeepLink.parse("https://untrusted.example/c/AB12"))
        XCTAssertNil(DeepLink.parse("https://cubbi.site/entrar#email=x%40example.com&code=123"))
        XCTAssertNil(DeepLink.parse("https://cubbi.site/entrar#email=x%40example.com&code=123456&code=987654"))
        XCTAssertNil(DeepLink.parse("https://cubbi.site/c/ab/extra"))
    }

    func testRestoreRejectsMismatchedSignedCookie() async throws {
        let state = StoredAuthState(session: makeSession(), cookies: [
            SessionCookie(name: "better-auth.session_token", value: signedCookie("cached", sessionToken: "other-token"))
        ], origin: "https://fixture.example")
        let store = AuthFixtureStore(state: state)
        let transport = ScriptedAuthTransport([])
        let restored = try await AuthService(api: makeAPI(transport: transport, store: store)).restoreSession()
        XCTAssertNil(restored)
        XCTAssertNil(try store.load())
        let requests = await transport.requests
        XCTAssertTrue(requests.isEmpty)
    }

    func testProfileRotationRevalidatesSameUserBeforeCommit() async throws {
        let valid = makeSession()
        let rotated = makeSession(name: "Maria", token: "new-token")
        let store = AuthFixtureStore(state: makeStored(valid))
        let transport = ScriptedAuthTransport([
            response(200, "{}", cookie: "rotated", sessionToken: "new-token"),
            response(200, try payload(rotated)),
            response(200, "[7]")
        ])
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        let generation = await api.sessionGeneration
        let result = try await auth.updateName("Maria", accountID: "owner", expectedGeneration: generation)
        XCTAssertEqual(result, rotated)
        let roots: [Int] = try await api.request(.get, path: "/nodes/roots", expectedGeneration: generation)
        XCTAssertEqual(roots, [7])
        let requests = await transport.requests
        XCTAssertEqual(requests.map { $0.url?.path }, ["/api/auth/update-user", "/api/auth/get-session", "/nodes/roots"])
        XCTAssertEqual(requests[0].value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding, "better-auth.session_token=\(signedCookie("cached"))")
        for request in requests.dropFirst() {
            XCTAssertEqual(request.value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding, "better-auth.session_token=\(signedCookie("rotated", sessionToken: "new-token"))")
        }
        XCTAssertEqual(try store.load()?.session, rotated)
        let finalGeneration = await api.sessionGeneration
        XCTAssertEqual(finalGeneration, generation)
    }

    func testProfileCookieMismatchNeverExposedToConcurrentRequest() async throws {
        let valid = makeSession()
        let other = makeSession(user: "other", token: "other-token")
        let store = AuthFixtureStore(state: makeStored(valid))
        let transport = PausedCredentialTransport(
            update: response(200, "{}", cookie: "other", sessionToken: "other-token"),
            validation: response(200, try payload(other))
        )
        let api = makeAPI(transport: transport, store: store)
        let auth = AuthService(api: api)
        _ = try await auth.restoreSession()
        let generation = await api.sessionGeneration
        let update = Task { try await auth.updateName("Maria", accountID: "owner", expectedGeneration: generation) }
        await transport.waitForValidation()
        XCTAssertEqual(try store.load()?.session, valid)
        let result: [Int] = try await api.request(.get, path: "/nodes/roots", expectedGeneration: generation)
        XCTAssertEqual(result, [7])
        let requests = await transport.requests
        XCTAssertEqual(requests.last?.value(forHTTPHeaderField: "Cookie")?.removingPercentEncoding, "better-auth.session_token=\(signedCookie("cached"))")
        await transport.finishValidation()
        do {
            _ = try await update.value
            XCTFail("Different user must not be installed")
        } catch {}
        let current = await auth.session()
        XCTAssertNil(current)
        XCTAssertNil(try store.load())
    }

    func testLoginRejectsMismatchedResponseToken() async throws {
        let valid = makeSession()
        let store = AuthFixtureStore()
        let transport = ScriptedAuthTransport([
            response(200, "{}", cookie: "other", sessionToken: "other-token"),
            response(200, try payload(valid))
        ])
        let auth = AuthService(api: makeAPI(transport: transport, store: store))
        do {
            _ = try await auth.verifyOTP(email: "user@example.org", code: "123456")
            XCTFail("Mismatched token must never establish a session")
        } catch {}
        let current = await auth.session()
        XCTAssertNil(current)
        XCTAssertNil(try store.load())
    }

    // Well-formed synthetic signature bytes; not a server HMAC. No cryptographic
    // verification bypass: injected transport alone represents fixture server validation.
    private func signedCookie(_ marker: String, sessionToken: String = "fixture") -> String {
        let byte = marker.utf8.reduce(UInt8(0)) { $0 &+ $1 }
        return sessionToken + "." + Data(repeating: byte, count: 32).base64EncodedString()
    }

    private func wireCookie(_ signed: String) -> String {
        signed.addingPercentEncoding(withAllowedCharacters: CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~"))!
    }

    private func makeAPI(transport: any HTTPTransport, store: AuthFixtureStore = AuthFixtureStore()) -> APIClient {
        APIClient(config: APIConfiguration(baseURL: URL(string: "https://fixture.example")!, timeZone: "America/Sao_Paulo"),
                  transport: transport, sessionStore: store)
    }

    private func makeSession(user: String = "owner", expires: String = "2099-12-31T00:00:00.000Z", name: String = "Ana", token: String = "fixture") -> AuthSession {
        let timestamp = "2026-01-01T00:00:00Z"
        return AuthSession(
            user: AuthUser(id: user, name: name, email: "user@example.org", emailVerified: true, createdAt: timestamp, updatedAt: timestamp),
            session: AuthSessionDetails(id: "session-\(user)", userId: user, expiresAt: expires, token: token, createdAt: timestamp, updatedAt: timestamp)
        )
    }

    private func makeStored(_ session: AuthSession) -> StoredAuthState {
        StoredAuthState(session: session, cookies: [SessionCookie(name: "better-auth.session_token", value: signedCookie("cached", sessionToken: session.session.token))],
                        origin: "https://fixture.example")
    }

    private func payload(_ session: AuthSession) throws -> String {
        String(decoding: try JSONEncoder().encode(session), as: UTF8.self)
    }

    private func response(_ status: Int, _ body: String, cookie: String? = nil, sessionToken: String = "fixture", headers: [String: String] = [:]) -> HTTPResponse {
        var fields = headers
        if let cookie { fields["Set-Cookie"] = "better-auth.session_token=\(wireCookie(signedCookie(cookie, sessionToken: sessionToken))); Path=/; Secure; HttpOnly" }
        return HTTPResponse(data: Data(body.utf8), statusCode: status, headers: fields)
    }
}

private actor ScriptedAuthTransport: HTTPTransport {
    private var responses: [HTTPResponse]
    private(set) var requests: [URLRequest] = []

    init(_ responses: [HTTPResponse]) { self.responses = responses }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        guard !responses.isEmpty else { throw URLError(.badServerResponse) }
        return responses.removeFirst()
    }
}

private final class AuthFixtureStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?
    private var revoked = false
    private let failDeletion: Bool

    init(state: StoredAuthState? = nil, failDeletion: Bool = false) {
        self.state = state
        self.failDeletion = failDeletion
    }

    func load() throws -> StoredAuthState? { lock.withLock { revoked ? nil : state } }
    func save(_ state: StoredAuthState) throws {
        lock.withLock {
            self.state = state
            revoked = false
        }
    }
    func clear() throws {
        try lock.withLock {
            revoked = true
            if failDeletion { throw FixtureStorageError.failedKeychainDeletion }
            state = nil
        }
    }
}

private enum FixtureStorageError: Error { case failedKeychainDeletion }

private actor PausedCredentialTransport: HTTPTransport {
    let update: HTTPResponse
    let validation: HTTPResponse
    private(set) var requests: [URLRequest] = []
    private var validationStarted = false
    private var waiter: CheckedContinuation<Void, Never>?
    private var release: CheckedContinuation<Void, Never>?

    init(update: HTTPResponse, validation: HTTPResponse) {
        self.update = update
        self.validation = validation
    }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        requests.append(request)
        switch request.url?.path {
        case "/api/auth/update-user": return update
        case "/api/auth/get-session":
            await withCheckedContinuation { continuation in
                release = continuation
                validationStarted = true
                waiter?.resume()
                waiter = nil
            }
            return validation
        case "/nodes/roots":
            return HTTPResponse(data: Data("[7]".utf8), statusCode: 200, headers: [:])
        default: throw URLError(.badServerResponse)
        }
    }

    func waitForValidation() async {
        if validationStarted { return }
        await withCheckedContinuation { waiter = $0 }
    }

    func finishValidation() {
        release?.resume()
        release = nil
    }
}
