import Combine
import CubbiCore
import SwiftUI
import UIKit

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
    let privateImages: CubbiPrivateInventoryImages

    @Published private(set) var imageEpoch = InventoryImageEpoch.initial
    @Published private(set) var revocationEpoch: UInt64 = 0
    @Published private(set) var revocationInProgress = false
    @Published private(set) var inventoryCoverage: InventoryReadCoverage?
    private var readSyncTask: Task<Void, Never>?
    private var summaryTask: Task<Void, Never>?
    private var imageObservation: Task<Void, Never>?
    private var imageMemoryWarning: AnyCancellable?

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
        self.privateImages = CubbiPrivateInventoryImages(
            scope: .init(accountID: accountID, generation: generation),
            api: api, repository: repository
        )
        imageObservation = Task { [weak self] in
            let events = await repository.imageAccessChanges()
            for await epoch in events {
                guard let self, self.active, !Task.isCancelled else { return }
                let previous = self.imageEpoch
                let revoked = previous.revocations != epoch.revocations
                    || previous.revocationInProgress != epoch.revocationInProgress
                    || previous.active != epoch.active
                self.imageEpoch = epoch
                if revoked {
                    self.revocationInProgress = epoch.revocationInProgress || !epoch.active
                    self.revocationEpoch &+= 1
                }
                await self.privateImages.observe(epoch)
            }
        }
        imageMemoryWarning = NotificationCenter.default.publisher(for: UIApplication.didReceiveMemoryWarningNotification)
            .sink { [weak self] _ in
                Task { @MainActor [weak self] in
                    await self?.privateImages.clearForMemoryPressure()
                }
            }
    }

    deinit {
        imageObservation?.cancel()
        readSyncTask?.cancel()
        summaryTask?.cancel()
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

    func requestInventorySync() {
        guard active, readSyncTask == nil else { return }
        let repository = repository
        readSyncTask = Task { [weak self, repository] in
            if let initial = try? await repository.inventoryReadCoverage(), !Task.isCancelled {
                self?.inventoryCoverage = initial
            }
            let progress = try? await repository.synchronizeOwnedScopes(maxScopes: 8, concurrency: 2)
            guard let self else { return }
            if !Task.isCancelled, self.active, let progress { self.inventoryCoverage = progress.coverage }
            self.readSyncTask = nil
        }
    }

    func cancelInventorySync() {
        readSyncTask?.cancel()
    }

    func scheduleSummaryRefresh() {
        guard active, summaryTask == nil else { return }
        summaryTask = Task { [weak self] in
            guard let self else { return }
            await self.refreshSummary()
            self.summaryTask = nil
        }
    }

    func close() async {
        active = false
        readSyncTask?.cancel()
        summaryTask?.cancel()
        inventoryCoverage = nil
        revocationInProgress = true
        revocationEpoch &+= 1
        imageEpoch = .closed
        imageObservation?.cancel()
        imageObservation = nil
        imageMemoryWarning?.cancel()
        imageMemoryWarning = nil
        await privateImages.invalidate()
        subscription = nil
        environmentCount = nil
        itemCount = nil
        reminderTime = nil
        planAccess = CubbiPlanAccess.resolve(hasActiveEntitlement: false, server: nil)
        await RevenueCatSession.shared.deactivate(accountID: accountID, expectedGeneration: generation)
    }
}
