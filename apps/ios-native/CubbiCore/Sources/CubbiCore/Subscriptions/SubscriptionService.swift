import Foundation

public enum SubscriptionPlan: String, Codable, Sendable { case free, pro }
public enum SubscriptionStatus: String, Codable, Sendable {
    case active, canceled, inactive
    case gracePeriod = "grace-period"
}

public struct SubscriptionLimits: Codable, Equatable, Sendable {
    public let nodes: Int
    public let imagesPerNode: Int
    public init(nodes: Int, imagesPerNode: Int) { self.nodes = nodes; self.imagesPerNode = imagesPerNode }
}

public struct SubscriptionUsage: Codable, Equatable, Sendable {
    public let nodes: Int
    public init(nodes: Int) { self.nodes = nodes }
}

public struct CubbiSubscription: Codable, Equatable, Sendable {
    public let plan: SubscriptionPlan
    public let entitlementId: String
    public let status: SubscriptionStatus
    public let productId: String?
    public let store: String?
    public let expiresAt: String?
    public let willRenew: Bool
    public let syncedAt: String?
    public let limits: SubscriptionLimits
    public let usage: SubscriptionUsage

    public init(plan: SubscriptionPlan, entitlementId: String, status: SubscriptionStatus, productId: String?, store: String?, expiresAt: String?, willRenew: Bool, syncedAt: String?, limits: SubscriptionLimits, usage: SubscriptionUsage) {
        self.plan = plan
        self.entitlementId = entitlementId
        self.status = status
        self.productId = productId
        self.store = store
        self.expiresAt = expiresAt
        self.willRenew = willRenew
        self.syncedAt = syncedAt
        self.limits = limits
        self.usage = usage
    }
}

public struct CubbiPlanAccess: Equatable, Sendable {
    public enum PhotoSlot: Equatable, Sendable { case available, premiumRequired, limitReached }
    public static let freeImagesPerNode = 1
    public static let premiumImagesPerNode = 10
    public let isPremium: Bool
    public let imagesPerNode: Int

    public static func resolve(hasActiveEntitlement: Bool, server: CubbiSubscription?) -> Self {
        let serverPremium = server?.plan == .pro
        if hasActiveEntitlement && !serverPremium { return .init(isPremium: true, imagesPerNode: premiumImagesPerNode) }
        return .init(isPremium: serverPremium, imagesPerNode: server?.limits.imagesPerNode ?? freeImagesPerNode)
    }

    public func slot(photoCount: Int) -> PhotoSlot {
        if photoCount < imagesPerNode { return .available }
        return isPremium ? .limitReached : .premiumRequired
    }
}

public struct SubscriptionService: Sendable {
    private let api: APIClient
    private let accountID: String
    private let expectedGeneration: UInt64

    public init(api: APIClient, accountID: String, expectedGeneration: UInt64) {
        self.api = api
        self.accountID = accountID
        self.expectedGeneration = expectedGeneration
    }

    public func current() async throws -> CubbiSubscription {
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        let value = try await api.request(.get, path: "/me/subscription", as: CubbiSubscription.self, expectedGeneration: expectedGeneration)
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        return value
    }

    public func sync() async throws -> CubbiSubscription {
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        let value = try await api.request(.post, path: "/me/subscription/sync", as: CubbiSubscription.self, expectedGeneration: expectedGeneration)
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        return value
    }
}
