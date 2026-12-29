import CubbiCore
import SwiftUI

@MainActor
final class NativeSessionFeatures: ObservableObject {
    let api: APIClient
    let auth: AuthService
    let accountID: String
    let generation: UInt64
    let repository: NodeRepository
    let extras: InventoryExtrasService
    let media: MediaClient
    let subscriptionService: SubscriptionService

    @Published private(set) var subscription: CubbiSubscription?
    @Published private(set) var planAccess = CubbiPlanAccess.resolve(hasActiveEntitlement: false, server: nil)
    @Published private(set) var environmentCount: Int?
    @Published private(set) var itemCount: Int?
    @Published private(set) var reminderTime: String?
    private var active = true

    init(api: APIClient, accountID: String, generation: UInt64, repository: NodeRepository) {
        self.api = api
        self.auth = AuthService(api: api)
        self.accountID = accountID
        self.generation = generation
        self.repository = repository
        self.extras = InventoryExtrasService(api: api, expectedGeneration: generation, repository: repository)
        self.media = MediaClient(api: api, accountID: accountID, expectedGeneration: generation)
        self.subscriptionService = SubscriptionService(api: api, accountID: accountID, expectedGeneration: generation)
    }

    var remainingNodes: Int? {
        guard let subscription, subscription.limits.nodes > 0 else { return nil }
        return max(0, subscription.limits.nodes - subscription.usage.nodes)
    }

    func refreshPlan() async {
        guard active else { return }
        async let serverResult = try? subscriptionService.current()
        async let entitlementResult = storeEntitlement()
        let (server, entitlement) = await (serverResult, entitlementResult)
        guard active, !Task.isCancelled else { return }
        do { try await api.validateSession(accountID: accountID, generation: generation) } catch { return }
        if let server {
            subscription = server
            itemCount = server.usage.nodes
        }
        planAccess = CubbiPlanAccess.resolve(hasActiveEntitlement: entitlement == true, server: subscription)
    }

    private func storeEntitlement() async -> Bool? {
        #if DEBUG
        if UITestHarness.isEnabled(config: api.config) { return false }
        #endif
        return try? await RevenueCatSession.shared.hasActiveEntitlement(api: api, accountID: accountID, expectedGeneration: generation)
    }

    func refreshSummary() async {
        guard active else { return }
        if let status = try? await repository.scopeStatus(parentId: nil), status.isComplete,
           let roots = try? await repository.localRoots(), active { environmentCount = roots.count }
        async let plan: Void = refreshPlan()
        if let prefs = try? await extras.reminderPreferences(), active { reminderTime = prefs.reminderTime }
        await plan
    }

    func close() async {
        active = false
        subscription = nil
        environmentCount = nil
        itemCount = nil
        reminderTime = nil
        planAccess = CubbiPlanAccess.resolve(hasActiveEntitlement: false, server: nil)
        await RevenueCatSession.shared.deactivate(accountID: accountID, expectedGeneration: generation)
    }
}
