import Foundation

public struct GoogleSignInRequest: Sendable {
    public let authorizationURL: URL
    public let generation: UInt64
}

public actor AuthService {
    private let api: APIClient
    private var pendingGoogleGeneration: UInt64?

    public init(api: APIClient) {
        self.api = api
    }

    public func restoreSession() async throws -> AuthSession? {
        try await api.restoreStoredSession()
    }

    public func refreshSession() async throws -> AuthSession? {
        try await api.refreshSession()
    }

    public func sessionChanges() async -> AsyncStream<AuthSession?> {
        await api.sessionChanges()
    }

    public func session() async -> AuthSession? {
        await api.currentSession()
    }

    public func requestOTP(email: String) async throws {
        let normalized = try Self.normalizedEmail(email)
        let generation = await api.sessionGeneration
        _ = try await api.sendAuth(.post, path: "/api/auth/email-otp/send-verification-otp",
                                   body: RequestOTP(email: normalized, type: "sign-in"), generation: generation)
    }

    public func verifyOTP(email: String, code: String) async throws -> AuthSession {
        let normalized = try Self.normalizedEmail(email)
        guard Self.isOTP(code) else {
            throw APIError(statusCode: 400, code: "INVALID_OTP", message: "Enter the six-digit code")
        }
        let generation = try await api.beginSignIn()
        pendingGoogleGeneration = nil
        do {
            _ = try await api.sendAuth(.post, path: "/api/auth/sign-in/email-otp",
                                       body: VerifyOTP(email: normalized, otp: code), generation: generation)
            return try await api.completeSignIn(generation: generation)
        } catch {
            try? await api.cancelSignIn(generation: generation)
            throw error
        }
    }

    public func updateName(_ name: String, accountID: String? = nil, expectedGeneration: UInt64? = nil) async throws -> AuthSession {
        let value = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard value.count >= 2 else {
            throw APIError(statusCode: 400, code: "validation-error", message: "Enter at least two characters")
        }
        let context = await api.sessionContext()
        guard let user = context.userID else { throw APIError.noSession }
        let generation = context.generation
        guard accountID.map({ $0 == user }) ?? true,
              expectedGeneration.map({ $0 == generation }) ?? true else {
            throw APIError.sessionChanged
        }
        _ = try await api.sendAuth(.post, path: "/api/auth/update-user",
                                   body: UpdateName(name: value), generation: generation)
        guard let result = try await api.refreshSession(), result.user.id == user else {
            throw APIError.sessionChanged
        }
        try await api.ensureGeneration(generation)
        return result
    }

    public func signOut() async throws {
        pendingGoogleGeneration = nil
        try await api.signOut()
    }

    public func deleteAccount(confirmation: String, accountID: String? = nil, expectedGeneration: UInt64? = nil) async throws {
        let context = await api.sessionContext()
        guard let user = context.userID else { throw APIError.noSession }
        let generation = context.generation
        guard accountID.map({ $0 == user }) ?? true,
              expectedGeneration.map({ $0 == generation }) ?? true else {
            throw APIError.sessionChanged
        }
        try await api.requestVoid(.delete, path: "/me", body: DeleteAccount(confirmation: confirmation),
                                  expectedGeneration: generation)
        try await api.clearSession(ifGeneration: generation)
        pendingGoogleGeneration = nil
    }

    public func beginGoogleSignIn() async throws -> GoogleSignInRequest {
        let generation = try await api.beginSignIn()
        pendingGoogleGeneration = generation
        do {
            let data = try await api.sendAuth(
                .post, path: "/api/auth/sign-in/social",
                body: GoogleBody(provider: "google", callbackURL: "ondetaapp://sign-in", errorCallbackURL: "ondetaapp://sign-in"),
                generation: generation
            )
            let response = try JSONDecoder().decode(GoogleResponse.self, from: data)
            guard response.redirect, let url = response.url else {
                throw APIError(statusCode: 0, code: "invalid-oauth-url", message: "Invalid Google sign-in response")
            }
            return GoogleSignInRequest(authorizationURL: try await api.oauthProxyURL(authorizationURL: url, generation: generation),
                                       generation: generation)
        } catch {
            await cancelSignIn(generation: generation)
            throw error
        }
    }

    public func completeGoogleSignIn(callbackURL: URL, generation: UInt64) async throws -> AuthSession {
        guard pendingGoogleGeneration == generation else { throw APIError.sessionChanged }
        do {
            guard let components = URLComponents(url: callbackURL, resolvingAgainstBaseURL: false),
                  components.scheme == "ondetaapp", components.host == "sign-in",
                  components.user == nil, components.password == nil, components.port == nil,
                  components.path.isEmpty || components.path == "/",
                  components.fragment == nil,
                  let items = components.queryItems,
                  items.filter({ $0.name == "cookie" }).count == 1,
                  let cookie = items.first(where: { $0.name == "cookie" })?.value, !cookie.isEmpty,
                  !items.contains(where: { $0.name == "error" }) else {
                throw APIError(statusCode: 400, code: "invalid-oauth-callback", message: "Google sign-in did not complete")
            }
            try await api.acceptGoogleCookie(cookie, generation: generation)
            let session = try await api.completeSignIn(generation: generation)
            if pendingGoogleGeneration == generation { pendingGoogleGeneration = nil }
            return session
        } catch {
            await cancelSignIn(generation: generation)
            throw error
        }
    }

    public func cancelSignIn(generation: UInt64) async {
        if pendingGoogleGeneration == generation { pendingGoogleGeneration = nil }
        try? await api.cancelSignIn(generation: generation)
    }

    public func signInWithApple(
        identityToken: String, authorizationCode: String, nonce: String,
        firstName: String? = nil, lastName: String? = nil
    ) async throws -> AuthSession {
        guard !identityToken.isEmpty, !authorizationCode.isEmpty, !nonce.isEmpty else {
            throw APIError(statusCode: 400, code: "invalid-apple-credential", message: "Incomplete Apple sign-in")
        }
        let generation = try await api.beginSignIn()
        pendingGoogleGeneration = nil
        let name = (firstName != nil || lastName != nil) ? AppleUser(name: .init(firstName: firstName, lastName: lastName)) : nil
        do {
            _ = try await api.sendAuth(
                .post, path: "/api/auth/sign-in/social",
                body: AppleBody(provider: "apple",
                                idToken: .init(token: identityToken, nonce: nonce, user: name),
                                additionalData: .init(authorizationCode: authorizationCode)),
                generation: generation, appleIDToken: true
            )
            return try await api.completeSignIn(generation: generation)
        } catch {
            try? await api.cancelSignIn(generation: generation)
            throw error
        }
    }

    static func isOTP(_ value: String) -> Bool {
        value.utf8.count == 6 && value.utf8.allSatisfy { (48...57).contains($0) }
    }

    private static func normalizedEmail(_ value: String) throws -> String {
        let email = value.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let sections = email.split(separator: "@", omittingEmptySubsequences: false)
        guard sections.count == 2, !sections[0].isEmpty, sections[1].contains("."),
              !sections[1].hasPrefix("."), !sections[1].hasSuffix("."),
              !email.contains(where: { $0.isWhitespace }) else {
            throw APIError(statusCode: 400, code: "INVALID_EMAIL", message: "Enter a valid email address")
        }
        return email
    }

    private struct RequestOTP: Encodable, Sendable { let email: String; let type: String }
    private struct VerifyOTP: Encodable, Sendable { let email: String; let otp: String }
    private struct UpdateName: Encodable, Sendable { let name: String }
    private struct DeleteAccount: Encodable, Sendable { let confirmation: String }
    private struct GoogleBody: Encodable, Sendable {
        let provider: String
        let callbackURL: String
        let errorCallbackURL: String
    }
    private struct GoogleResponse: Decodable {
        let redirect: Bool
        let url: URL?
    }
    private struct AppleName: Encodable, Sendable {
        let firstName: String?
        let lastName: String?
    }
    private struct AppleUser: Encodable, Sendable { let name: AppleName }
    private struct AppleToken: Encodable, Sendable {
        let token: String
        let nonce: String
        let user: AppleUser?
    }
    private struct AppleData: Encodable, Sendable { let authorizationCode: String }
    private struct AppleBody: Encodable, Sendable {
        let provider: String
        let idToken: AppleToken
        let additionalData: AppleData
    }
}
