import Foundation

public struct AuthUser: Codable, Equatable, Sendable {
    public let id: String
    public let name: String
    public let email: String
    public let emailVerified: Bool
    public let image: String?
    public let createdAt: String
    public let updatedAt: String

    public init(id: String, name: String, email: String, emailVerified: Bool, image: String? = nil, createdAt: String, updatedAt: String) {
        self.id = id
        self.name = name
        self.email = email
        self.emailVerified = emailVerified
        self.image = image
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

public struct AuthSessionDetails: Codable, Equatable, Sendable {
    public let id: String
    public let userId: String
    public let expiresAt: String
    public let token: String
    public let createdAt: String
    public let updatedAt: String
    public let ipAddress: String?
    public let userAgent: String?

    public init(id: String, userId: String, expiresAt: String, token: String, createdAt: String, updatedAt: String, ipAddress: String? = nil, userAgent: String? = nil) {
        self.id = id
        self.userId = userId
        self.expiresAt = expiresAt
        self.token = token
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.ipAddress = ipAddress
        self.userAgent = userAgent
    }
}

public struct AuthSession: Codable, Equatable, Sendable {
    public let user: AuthUser
    public let session: AuthSessionDetails

    public init(user: AuthUser, session: AuthSessionDetails) {
        self.user = user
        self.session = session
    }

    public var needsProfileName: Bool { user.name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }

    public var expirationDate: Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let fractional = formatter.date(from: session.expiresAt)
        formatter.formatOptions = [.withInternetDateTime]
        return fractional ?? formatter.date(from: session.expiresAt)
    }

    public func isValid(at now: Date = Date()) -> Bool {
        guard let expiration = expirationDate else { return false }
        return !user.id.isEmpty && !session.id.isEmpty && !session.token.isEmpty
            && session.userId == user.id && expiration > now
    }
}

public struct StoredAuthState: Codable, Equatable, Sendable {
    public let session: AuthSession
    public let cookies: [SessionCookie]
    public let origin: String

    public init(session: AuthSession, cookies: [SessionCookie], origin: String) {
        self.session = session
        self.cookies = cookies
        self.origin = origin
    }
}

public struct SessionCookie: Codable, Equatable, Sendable {
    public let name: String
    public let value: String
    public let expiresAt: Date?
    public let path: String
    public let secure: Bool

    public init(name: String, value: String, expiresAt: Date? = nil, path: String = "/", secure: Bool = true) {
        self.name = name
        self.value = value
        self.expiresAt = expiresAt
        self.path = path
        self.secure = secure
    }

    func matches(path target: String, secureConnection: Bool, now: Date = Date()) -> Bool {
        guard !(expiresAt.map { $0 <= now } ?? false), !value.isEmpty,
              !secure || secureConnection else { return false }
        if target == path { return true }
        return target.hasPrefix(path.hasSuffix("/") ? path : path + "/")
    }
}

public protocol SessionStore: Sendable {
    func load() throws -> StoredAuthState?
    func save(_ state: StoredAuthState) throws
    func clear() throws
}
