import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public actor APIClient {
    public nonisolated let config: APIConfiguration
    private let transport: any HTTPTransport
    private let sessionStore: any SessionStore
    private let legacyMigration: LegacyExpoSessionMigration?
    private var locale: String
    private var timeZone: String
    private var jar = CookieJar()
    private var activeSession: AuthSession?
    private var sessionDeadline: Date?
    private var expiryTask: Task<Void, Never>?
    private var restored = false
    private var sessionObservers: [UUID: AsyncStream<AuthSession?>.Continuation] = [:]
    private var recovery: (id: UUID, generation: UInt64, task: Task<AuthSession?, Error>)?
    private var credentialRevision: UInt64 = 0
    public private(set) var sessionGeneration: UInt64 = 0
    public var sessionUserID: String? { currentSession()?.user.id }

    public init(
        config: APIConfiguration,
        transport: any HTTPTransport = URLSessionTransport(),
        sessionStore: any SessionStore = KeychainSessionStore(),
        legacyMigration: LegacyExpoSessionMigration? = nil
    ) {
        self.config = config
        self.transport = transport
        self.sessionStore = sessionStore
        self.legacyMigration = legacyMigration
        locale = config.locale
        timeZone = config.timeZone
    }

    public func setLocale(_ value: String) { locale = value }
    public func setTimeZone(_ value: String) { timeZone = value }

    public func request<T: Decodable & Sendable>(
        _ method: HTTPMethod, path: String, query: [URLQueryItem] = [],
        body: (any Encodable & Sendable)? = nil, as type: T.Type = T.self,
        authentication: APIAuthentication = .required, expectedGeneration: UInt64? = nil,
        timeout: TimeInterval = 15
    ) async throws -> T {
        try await requestEncoded(method, path: path, query: query, body: try encode(body),
                                 as: type, authentication: authentication,
                                 expectedGeneration: expectedGeneration, timeout: timeout)
    }

    public func requestEncoded<T: Decodable & Sendable>(
        _ method: HTTPMethod, path: String, query: [URLQueryItem] = [],
        body: Data? = nil, as type: T.Type = T.self,
        authentication: APIAuthentication = .required, expectedGeneration: UInt64? = nil,
        timeout: TimeInterval = 15
    ) async throws -> T {
        let result = try await dataRequest(method, path: path, query: query, body: body,
                                           authentication: authentication,
                                           expectedGeneration: expectedGeneration, timeout: timeout)
        return try decode(type, from: result)
    }

    public func requestVoid(
        _ method: HTTPMethod, path: String, query: [URLQueryItem] = [],
        body: (any Encodable & Sendable)? = nil,
        authentication: APIAuthentication = .required, expectedGeneration: UInt64? = nil,
        timeout: TimeInterval = 15
    ) async throws {
        try await requestVoidEncoded(method, path: path, query: query, body: try encode(body),
                                     authentication: authentication,
                                     expectedGeneration: expectedGeneration, timeout: timeout)
    }

    public func requestVoidEncoded(
        _ method: HTTPMethod, path: String, query: [URLQueryItem] = [],
        body: Data? = nil, authentication: APIAuthentication = .required,
        expectedGeneration: UInt64? = nil, timeout: TimeInterval = 15
    ) async throws {
        _ = try await dataRequest(method, path: path, query: query, body: body,
                                  authentication: authentication,
                                  expectedGeneration: expectedGeneration, timeout: timeout)
    }

    public func currentSession() -> AuthSession? {
        guard let activeSession else { return nil }
        guard let sessionDeadline, sessionDeadline > Date() else {
            _ = try? clearSession()
            return nil
        }
        return activeSession
    }

    private func installSession(_ session: AuthSession, using candidate: CookieJar, tokenURL: URL) {
        credentialRevision &+= 1
        activeSession = session
        jar = candidate
        sessionDeadline = [session.expirationDate, candidate.sessionTokenExpiration(for: tokenURL)].compactMap { $0 }.min()
        scheduleExpiry()
    }

    private func scheduleExpiry() {
        expiryTask?.cancel()
        guard let deadline = sessionDeadline, activeSession != nil else {
            expiryTask = nil
            return
        }
        let generation = sessionGeneration
        let delay = min(max(0, deadline.timeIntervalSinceNow), 86_400)
        expiryTask = Task { [weak self] in
            do {
                try await Task.sleep(for: .seconds(delay))
            } catch {
                return
            }
            await self?.expireIfNecessary(generation: generation, deadline: deadline)
        }
    }

    private func expireIfNecessary(generation: UInt64, deadline: Date) {
        guard generation == sessionGeneration, deadline == sessionDeadline else { return }
        if currentSession() != nil { scheduleExpiry() }
    }

    public func sessionChanges() -> AsyncStream<AuthSession?> {
        let id = UUID()
        let (stream, continuation) = AsyncStream<AuthSession?>.makeStream()
        let initial = currentSession()
        sessionObservers[id] = continuation
        continuation.yield(initial)
        continuation.onTermination = { @Sendable [weak self] _ in
            Task { await self?.removeSessionObserver(id) }
        }
        return stream
    }

    private func removeSessionObserver(_ id: UUID) {
        sessionObservers.removeValue(forKey: id)
    }

    private func publishSession() {
        let session = currentSession()
        for observer in sessionObservers.values { observer.yield(session) }
    }

    public func sessionContext() -> (userID: String?, generation: UInt64) {
        let userID = currentSession()?.user.id
        return (userID, sessionGeneration)
    }

    public func validateSession(accountID: String, generation: UInt64) throws {
        guard let session = currentSession() else { throw APIError.noSession }
        guard session.user.id == accountID, sessionGeneration == generation else {
            throw APIError.sessionChanged
        }
    }

    public func assistantRequest(body: Data, accountID: String, expectedGeneration: UInt64) throws -> URLRequest {
        try validateSession(accountID: accountID, generation: expectedGeneration)
        let url = try makeURL(path: "/assistant/chat")
        guard let session = currentSession(), let cookie = jar.header(for: url),
              matchingSessionCookie(session: session, in: jar, url: url) != nil else { throw APIError.noSession }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 60)
        request.httpMethod = "POST"
        request.httpShouldHandleCookies = false
        request.httpBody = body
        request.setValue(cookie, forHTTPHeaderField: "Cookie")
        request.setValue("text/event-stream", forHTTPHeaderField: "Accept")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(locale, forHTTPHeaderField: "Accept-Language")
        request.setValue(timeZone, forHTTPHeaderField: "X-Timezone")
        return request
    }

    func clearSession(ifGeneration generation: UInt64) throws {
        try ensureGeneration(generation)
        _ = try clearSession()
    }

    func restoreStoredSession() async throws -> AuthSession? {
        guard !restored else { return currentSession() }
        let stored = try sessionStore.load()
        restored = true
        guard let stored else { return try await restoreLegacySessionIfEligible() }
        let candidate = CookieJar(cookies: stored.cookies)
        let url = try makeURL(path: "/api/auth/get-session")
        guard stored.origin == origin, stored.session.isValid(),
              matchingSessionCookie(session: stored.session, in: candidate, url: url) != nil else {
            try sessionStore.clear()
            return nil
        }
        sessionGeneration &+= 1
        installSession(stored.session, using: candidate, tokenURL: url)
        publishSession()
        return activeSession
    }

    private func restoreLegacySessionIfEligible() async throws -> AuthSession? {
        guard let legacyMigration, let admission = sessionStore as? any LegacySessionImportAdmission,
              activeSession == nil else { return nil }
        let generation = sessionGeneration
        do {
            guard let claim = try admission.claimLegacySessionImport(),
                  let candidate = try legacyMigration.candidate(baseURL: config.baseURL) else { return nil }
            try ensureGeneration(generation)
            let url = try makeURL(path: "/api/auth/get-session",
                                  query: [.init(name: "disableCookieCache", value: "true")])
            var candidateJar = CookieJar(cookies: candidate.cookies)
            guard let cookie = candidateJar.header(for: url) else { return nil }
            let response = try await send(.get, url: url, body: nil, cookie: cookie, timeout: 15,
                                          authHeaders: ["expo-origin": "ondetaapp://", "x-skip-oauth-proxy": "true"])
            try ensureGeneration(generation)
            guard (200..<300).contains(response.statusCode),
                  let result = try decode(AuthSession?.self, from: response.data), result.isValid(),
                  result.user.id == candidate.session.user.id,
                  result.session.id == candidate.session.session.id else { return nil }
            candidateJar.merge(response.header("Set-Cookie"), url: url)
            let sessionTokens = candidateJar.cookies.filter {
                ["__Secure-better-auth.session_token", "__Host-better-auth.session_token", "better-auth.session_token"].contains($0.name)
                    && $0.matches(path: url.path, secureConnection: true)
            }
            guard sessionTokens.count == 1, let validatedCookie = sessionTokens.first,
                  validatedCookie.name == "__Secure-better-auth.session_token",
                  LegacyExpoSessionMigration.matchesSignedToken(validatedCookie.value, session: result) else { return nil }
            let state = StoredAuthState(session: result, cookies: candidateJar.cookies, origin: origin)
            guard try admission.commitLegacySessionImport(state, claim: claim) else { return nil }
            sessionGeneration &+= 1
            installSession(result, using: candidateJar, tokenURL: url)
            publishSession()
            return currentSession()
        } catch {
            if generation != sessionGeneration { return currentSession() }
            return nil
        }
    }

    func beginSignIn() throws -> UInt64 {
        try clearSession()
        return sessionGeneration
    }

    func cancelSignIn(generation: UInt64) throws {
        guard sessionGeneration == generation, activeSession == nil else { return }
        try clearSession()
    }

    @discardableResult
    func clearSession() throws -> UInt64 {
        sessionGeneration &+= 1
        credentialRevision &+= 1
        activeSession = nil
        sessionDeadline = nil
        expiryTask?.cancel()
        expiryTask = nil
        jar = CookieJar()
        recovery?.task.cancel()
        recovery = nil
        restored = true
        defer { publishSession() }
        try sessionStore.clear()
        return sessionGeneration
    }

    func sendAuth(
        _ method: HTTPMethod, path: String, query: [URLQueryItem] = [],
        body: (any Encodable & Sendable)? = nil,
        generation: UInt64, appleIDToken: Bool = false
    ) async throws -> Data {
        try ensureGeneration(generation)
        let requestJar = jar
        let requestOwner = activeSession?.user.id
        let url = try makeURL(path: path, query: query)
        if let current = activeSession {
            guard matchingSessionCookie(session: current, in: requestJar, url: url) != nil else {
                _ = try clearSession()
                throw APIError.noSession
            }
        }
        let response = try await send(
            method, url: url, body: try encode(body),
            cookie: appleIDToken ? nil : requestJar.header(for: url), timeout: 15,
            authHeaders: appleIDToken ? ["x-skip-oauth-proxy": "true"] : [
                "expo-origin": "ondetaapp://", "x-skip-oauth-proxy": "true"
            ]
        )
        try ensureGeneration(generation)
        guard (200..<300).contains(response.statusCode) else { throw APIError.from(response) }
        var candidate = requestJar
        candidate.merge(response.header("Set-Cookie"), url: url)
        if let requestOwner {
            try validateSession(accountID: requestOwner, generation: generation)
            let tokenURL = try makeURL(path: "/api/auth/get-session")
            guard activeSessionCookies(in: candidate, url: tokenURL).count == 1 else {
                _ = try clearSession()
                throw APIError.noSession
            }
            guard let refreshed = try await startRecovery(
                generation: generation, expectedUser: requestOwner,
                using: candidate, superseding: true
            ), refreshed.user.id == requestOwner else { throw APIError.noSession }
            try ensureGeneration(generation)
        } else {
            guard activeSession == nil else { throw APIError.sessionChanged }
            jar = candidate
        }
        return response.data
    }

    func oauthProxyURL(authorizationURL: URL, generation: UInt64) throws -> URL {
        try ensureGeneration(generation)
        guard authorizationURL.scheme == "https", authorizationURL.host != nil,
              authorizationURL.user == nil, authorizationURL.password == nil,
              authorizationURL.fragment == nil else {
            throw APIError(statusCode: 0, code: "invalid-oauth-url", message: "Invalid sign-in URL")
        }
        let url = try makeURL(path: "/api/auth/expo-authorization-proxy")
        var query = [URLQueryItem(name: "authorizationURL", value: authorizationURL.absoluteString)]
        if let value = jar.oauthState(for: url) {
            query.append(URLQueryItem(name: "oauthState", value: value))
        }
        return try makeURL(path: "/api/auth/expo-authorization-proxy", query: query)
    }

    func acceptGoogleCookie(_ header: String, generation: UInt64) throws {
        try ensureGeneration(generation)
        guard activeSession == nil else { throw APIError.sessionChanged }
        jar.merge(header, url: try makeURL(path: "/api/auth/callback/google"))
        guard jar.hasSessionToken(for: try makeURL(path: "/api/auth/get-session")) else {
            throw APIError.noSession
        }
    }

    func completeSignIn(generation: UInt64) async throws -> AuthSession {
        try ensureGeneration(generation)
        guard activeSession == nil else { throw APIError.sessionChanged }
        let result = try await fetchSession(generation: generation, bypassCache: true, expectedUser: nil)
        guard let result else { throw APIError.noSession }
        return result
    }

    public func refreshSession() async throws -> AuthSession? {
        guard let expected = currentSession()?.user.id else { return nil }
        let generation = sessionGeneration
        return try await startRecovery(generation: generation, expectedUser: expected)
    }

    private func startRecovery(
        generation: UInt64, expectedUser: String,
        using candidate: CookieJar? = nil, superseding: Bool = false
    ) async throws -> AuthSession? {
        try validateSession(accountID: expectedUser, generation: generation)
        if let recovery, recovery.generation == generation {
            if !superseding {
                let result = try await recovery.task.value
                if result != nil { try ensureGeneration(generation) }
                return result
            }
            recovery.task.cancel()
        }
        let id = UUID()
        let task = Task {
            try await self.fetchSession(generation: generation, bypassCache: true,
                                        expectedUser: expectedUser, using: candidate)
        }
        recovery = (id, generation, task)
        defer { if recovery?.id == id { recovery = nil } }
        let result = try await task.value
        if result != nil { try ensureGeneration(generation) }
        return result
    }

    func signOut() async throws {
        let url = try makeURL(path: "/api/auth/sign-out")
        let cookie = currentSession().flatMap { session in
            matchingSessionCookie(session: session, in: jar, url: url) == nil ? nil : jar.header(for: url)
        }
        var storageError: (any Error)?
        do {
            _ = try clearSession()
        } catch {
            storageError = error
        }
        if let cookie {
            do {
                let response = try await send(.post, url: url, body: Data("{}".utf8), cookie: cookie, timeout: 15,
                                              authHeaders: ["expo-origin": "ondetaapp://", "x-skip-oauth-proxy": "true"])
                guard (200..<300).contains(response.statusCode) else { throw APIError.from(response) }
            } catch {
                if let storageError { throw storageError }
                throw error
            }
        }
        if let storageError { throw storageError }
    }

    private func fetchSession(
        generation: UInt64, bypassCache: Bool, expectedUser: String?,
        using suppliedJar: CookieJar? = nil, retryOnRevisionChange: Bool = true
    ) async throws -> AuthSession? {
        try ensureGeneration(generation)
        let requestJar = suppliedJar ?? jar
        let revision = credentialRevision
        let query = bypassCache ? [URLQueryItem(name: "disableCookieCache", value: "true")] : []
        let url = try makeURL(path: "/api/auth/get-session", query: query)
        let response = try await send(.get, url: url, body: nil, cookie: requestJar.header(for: url), timeout: 15,
                                      authHeaders: ["expo-origin": "ondetaapp://", "x-skip-oauth-proxy": "true"])
        try ensureGeneration(generation)
        try Task.checkCancellation()
        if revision != credentialRevision {
            guard let expectedUser, let current = currentSession(), current.user.id == expectedUser else {
                throw APIError.sessionChanged
            }
            if retryOnRevisionChange {
                return try await fetchSession(generation: generation, bypassCache: bypassCache,
                                              expectedUser: expectedUser, retryOnRevisionChange: false)
            }
            return current
        }
        if response.statusCode == 401 {
            _ = try clearSession()
            return nil
        }
        guard (200..<300).contains(response.statusCode) else { throw APIError.from(response) }
        let result = try decode(AuthSession?.self, from: response.data)
        var candidate = requestJar
        candidate.merge(response.header("Set-Cookie"), url: url)
        guard let result, result.isValid(),
              expectedUser.map({ result.user.id == $0 }) ?? true,
              matchingSessionCookie(session: result, in: candidate, url: url) != nil else {
            _ = try clearSession()
            return nil
        }
        try persist(result, using: candidate)
        installSession(result, using: candidate, tokenURL: url)
        publishSession()
        return result
    }

    private func activeSessionCookies(in jar: CookieJar, url: URL) -> [SessionCookie] {
        jar.cookies.filter {
            ["__Secure-better-auth.session_token", "__Host-better-auth.session_token", "better-auth.session_token"].contains($0.name)
                && !$0.value.isEmpty && ($0.expiresAt.map { $0 > Date() } ?? true)
                && (!$0.secure || url.scheme == "https")
        }
    }

    private func matchingSessionCookie(session: AuthSession, in jar: CookieJar, url: URL) -> SessionCookie? {
        let cookies = activeSessionCookies(in: jar, url: url)
        guard cookies.count == 1, let cookie = cookies.first, cookie.path == "/",
              cookie.matches(path: url.path, secureConnection: url.scheme == "https"),
              LegacyExpoSessionMigration.matchesSignedToken(cookie.value, session: session) else { return nil }
        return cookie
    }

    private func persist(_ session: AuthSession, using jar: CookieJar) throws {
        try sessionStore.save(.init(session: session, cookies: jar.cookies, origin: origin))
    }

    private var origin: String {
        let scheme = config.baseURL.scheme?.lowercased() ?? ""
        let host = config.baseURL.host?.lowercased() ?? ""
        let port = config.baseURL.port.map { ":\($0)" } ?? ""
        return "\(scheme)://\(host)\(port)"
    }

    private func dataRequest(
        _ method: HTTPMethod, path: String, query: [URLQueryItem], body: Data?,
        authentication: APIAuthentication, expectedGeneration: UInt64?, timeout: TimeInterval
    ) async throws -> Data {
        let session = currentSession()
        let generation = sessionGeneration
        if let expectedGeneration { try ensureGeneration(expectedGeneration) }
        let user = session?.user.id
        if authentication == .required, session == nil { throw APIError.noSession }
        let url = try makeURL(path: path, query: query)
        let cookie: String?
        if authentication != .none, let session {
            guard matchingSessionCookie(session: session, in: jar, url: url) != nil,
                  let verifiedHeader = jar.header(for: url) else { throw APIError.noSession }
            cookie = verifiedHeader
        } else {
            cookie = nil
        }
        let response = try await send(method, url: url, body: body, cookie: cookie, timeout: timeout)
        try ensureGeneration(generation)
        guard response.statusCode == 401, authentication == .required, let user else {
            guard (200..<300).contains(response.statusCode) else { throw APIError.from(response) }
            return response.data
        }
        guard let recovered = try await refreshSession(), recovered.user.id == user else {
            throw APIError.noSession
        }
        try ensureGeneration(generation)
        guard method == .get else { throw APIError.from(response) }
        guard let current = currentSession(), let newCookie = jar.header(for: url),
              matchingSessionCookie(session: current, in: jar, url: url) != nil else { throw APIError.noSession }
        let retryRevision = credentialRevision
        let retry = try await send(method, url: url, body: body, cookie: newCookie, timeout: timeout)
        try ensureGeneration(generation)
        if retry.statusCode == 401, retryRevision == credentialRevision { _ = try clearSession() }
        guard (200..<300).contains(retry.statusCode) else { throw APIError.from(retry) }
        return retry.data
    }

    func ensureGeneration(_ generation: UInt64) throws {
        _ = currentSession()
        guard sessionGeneration == generation else { throw APIError.sessionChanged }
    }

    private func makeURL(path: String, query: [URLQueryItem] = []) throws -> URL {
        guard var components = URLComponents(url: config.baseURL, resolvingAgainstBaseURL: false),
              let scheme = components.scheme, Self.allowedScheme(scheme),
              components.host != nil, components.user == nil, components.password == nil,
              components.query == nil, components.fragment == nil,
              path.hasPrefix("/"), !path.hasPrefix("//"), !path.contains("?"), !path.contains("#"),
              !path.split(separator: "/").contains(where: { $0 == "." || $0 == ".." }) else {
            throw APIError(statusCode: 0, code: "invalid-url", message: "Invalid API URL")
        }
        components.path = components.path.hasSuffix("/") ? String(components.path.dropLast()) + path : components.path + path
        components.queryItems = query.isEmpty ? nil : query
        guard let url = components.url else {
            throw APIError(statusCode: 0, code: "invalid-url", message: "Invalid API URL")
        }
        return url
    }

    private static func allowedScheme(_ scheme: String) -> Bool {
        if scheme == "https" { return true }
        #if DEBUG
        return scheme == "http"
        #else
        return false
        #endif
    }

    private func send(
        _ method: HTTPMethod, url: URL, body: Data?, cookie: String?, timeout: TimeInterval,
        authHeaders: [String: String] = [:]
    ) async throws -> HTTPResponse {
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)
        request.httpMethod = method.rawValue
        request.httpShouldHandleCookies = false
        request.httpBody = body
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue(locale, forHTTPHeaderField: "Accept-Language")
        request.setValue(timeZone, forHTTPHeaderField: "X-Timezone")
        if body != nil { request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        if let cookie { request.setValue(cookie, forHTTPHeaderField: "Cookie") }
        for (key, value) in authHeaders { request.setValue(value, forHTTPHeaderField: key) }
        do {
            let response = try await transport.send(request)
            try Task.checkCancellation()
            return response
        } catch is CancellationError {
            throw CancellationError()
        } catch let error as APIError {
            throw error
        } catch {
            if Task.isCancelled || (error as? URLError)?.code == .cancelled { throw CancellationError() }
            throw APIError(statusCode: 0, code: "network-error", message: "Unable to connect")
        }
    }

    private func encode(_ body: (any Encodable & Sendable)?) throws -> Data? {
        guard let body else { return nil }
        return try JSONEncoder().encode(body)
    }

    private func decode<T: Decodable>(_ type: T.Type, from data: Data) throws -> T {
        do {
            return try JSONDecoder().decode(type, from: data)
        } catch {
            throw APIError(statusCode: 0, code: "invalid-response", message: "Invalid response from service")
        }
    }
}
