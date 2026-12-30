import CubbiCore
import Foundation
import RevenueCat

struct StoreSessionScope: Equatable, Sendable {
    let accountID: String
    let generation: UInt64
}

struct CubbiStorePlan: Identifiable, Equatable, Sendable {
    enum Period: String, Sendable { case monthly, annual }
    let id: String
    let productID: String
    let period: Period
    let priceString: String
    let monthlyPriceString: String
    let price: Decimal
    let currencyCode: String?
    let trialDays: Int?
}

struct CubbiStoreEntitlement: Sendable {
    let productID: String
    let expiresAt: Date?
    let willRenew: Bool
}

struct CubbiStoreSnapshot: Sendable {
    let entitlement: CubbiStoreEntitlement?
    let managementURL: URL?
    let plans: [CubbiStorePlan]
}

enum CubbiStoreError: Error, Sendable { case unconfigured, unavailable, sessionChanged, alreadySubscribed, reconciliationRequired }

struct CubbiStoreReconciliation: Sendable {
    let subscription: CubbiSubscription
    let stillPending: Bool
}

actor RevenueCatSession {
    static let shared = RevenueCatSession()
    private var activeScope: StoreSessionScope?
    private var locked = false
    private var waiters: [CheckedContinuation<Void, Never>] = []

    nonisolated static var hasAPIKey: Bool { apiKey != nil }

    private nonisolated static var apiKey: String? {
        let key = (Bundle.main.object(forInfoDictionaryKey: "RevenueCatAPIKey") as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        if key.hasPrefix("appl_"), key.count > 5 { return key }
        #if DEBUG
        if key.hasPrefix("test_"), key.count > 5 { return key }
        #endif
        return nil
    }

    private nonisolated static var entitlementID: String {
        let value = (Bundle.main.object(forInfoDictionaryKey: "RevenueCatEntitlementID") as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
        if let value, !value.isEmpty, !value.contains("$(") { return value }
        return "pro"
    }

    func activate(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        _ = try await bind(api: api, scope: .init(accountID: accountID, generation: expectedGeneration))
    }

    func deactivate(accountID: String, expectedGeneration: UInt64) async {
        await acquire()
        defer { release() }
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        guard activeScope == scope else { return }
        activeScope = nil
        if Purchases.isConfigured, Purchases.shared.appUserID == accountID, !Purchases.shared.isAnonymous {
            _ = try? await Purchases.shared.logOut()
        }
    }

    func hasActiveEntitlement(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws -> Bool {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        let sdk = try await bind(api: api, scope: scope)
        let info = try await sdk.customerInfo()
        try await assertCurrent(api, scope: scope)
        return info.entitlements.active[Self.entitlementID] != nil
    }

    func snapshot(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws -> CubbiStoreSnapshot {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        let sdk = try await bind(api: api, scope: scope)
        let info = try await sdk.customerInfo()
        let offerings = try await sdk.offerings()
        let packages = (offerings.current?.availablePackages ?? []).filter { $0.packageType == .annual || $0.packageType == .monthly }
        let eligibility = await sdk.checkTrialOrIntroDiscountEligibility(productIdentifiers: packages.map { $0.storeProduct.productIdentifier })
        try await assertCurrent(api, scope: scope)
        let entitlement = info.entitlements.active[Self.entitlementID].map {
            CubbiStoreEntitlement(productID: $0.productIdentifier, expiresAt: $0.expirationDate, willRenew: $0.willRenew)
        }
        let plans = packages.map { item -> CubbiStorePlan in
            let product = item.storeProduct
            let period: CubbiStorePlan.Period = item.packageType == .annual ? .annual : .monthly
            let trial = eligibility[product.productIdentifier]?.status == .eligible ? Self.trialDays(product) : nil
            return .init(id: item.identifier, productID: product.productIdentifier, period: period, priceString: item.localizedPriceString,
                         monthlyPriceString: product.localizedPricePerMonth ?? item.localizedPriceString,
                         price: product.price, currencyCode: product.currencyCode, trialDays: trial)
        }.sorted { $0.period == .annual && $1.period != .annual }
        return .init(entitlement: entitlement, managementURL: info.managementURL, plans: plans)
    }

    func reconciliationNeeded(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws -> Bool {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        let marker = try reconciliationStore(api: api, accountID: accountID)
        let pending = try marker.pending() != nil
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        return pending
    }

    func observeEntitlementReconciliation(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        let sdk = try await bind(api: api, scope: scope)
        let info = try await sdk.customerInfo(fetchPolicy: .fetchCurrent)
        try await assertCurrent(api, scope: scope)
        if info.entitlements.active[Self.entitlementID] != nil {
            try reconciliationStore(api: api, accountID: accountID).recordObservedEntitlement()
        }
    }

    func reconcile(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws -> CubbiStoreReconciliation {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        let sdk = try await bind(api: api, scope: scope)
        let marker = try reconciliationStore(api: api, accountID: accountID)
        let service = SubscriptionService(api: api, accountID: accountID, expectedGeneration: expectedGeneration)
        let confirmed = try await service.sync()
        let info = try await sdk.customerInfo(fetchPolicy: .fetchCurrent)
        try await assertCurrent(api, scope: scope)
        let resolved = try marker.reconcile(backendPlan: confirmed.plan, storeHasActiveEntitlement: info.entitlements.active[Self.entitlementID] != nil)
        return .init(subscription: confirmed, stillPending: !resolved)
    }

    func purchase(packageID: String, api: APIClient, accountID: String, expectedGeneration: UInt64) async throws -> Bool {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        let sdk = try await bind(api: api, scope: scope)
        let marker = try reconciliationStore(api: api, accountID: accountID)
        guard try marker.pending() == nil else { throw CubbiStoreError.reconciliationRequired }
        let offerings = try await sdk.offerings()
        guard let package = offerings.current?.availablePackages.first(where: { $0.identifier == packageID && ($0.packageType == .monthly || $0.packageType == .annual) }) else { throw CubbiStoreError.unavailable }
        let service = SubscriptionService(api: api, accountID: accountID, expectedGeneration: expectedGeneration)
        let backend = try await service.current()
        let info = try await sdk.customerInfo(fetchPolicy: .fetchCurrent)
        try await assertCurrent(api, scope: scope)
        let storeActive = info.entitlements.active[Self.entitlementID] != nil
        if storeActive && backend.plan != .pro {
            try marker.recordObservedEntitlement()
            throw CubbiStoreError.reconciliationRequired
        }
        guard !storeActive, backend.plan == .free else { throw CubbiStoreError.alreadySubscribed }
        try marker.beginPurchase()
        let result = try await sdk.purchase(package: package)
        try await assertCurrent(api, scope: scope)
        if result.userCancelled {
            try marker.clearCancelledPurchase()
            return false
        }
        return true
    }

    func restore(api: APIClient, accountID: String, expectedGeneration: UInt64) async throws {
        await acquire()
        defer { release() }
        try Task.checkCancellation()
        let scope = StoreSessionScope(accountID: accountID, generation: expectedGeneration)
        let sdk = try await bind(api: api, scope: scope)
        let marker = try reconciliationStore(api: api, accountID: accountID)
        try await assertCurrent(api, scope: scope)
        try marker.beginRestore()
        _ = try await sdk.restorePurchases()
        try await assertCurrent(api, scope: scope)
    }

    private func reconciliationStore(api: APIClient, accountID: String) throws -> SubscriptionReconciliationStore {
        try SubscriptionReconciliationStore(accountID: accountID, baseURL: api.config.baseURL)
    }

    private func bind(api: APIClient, scope: StoreSessionScope) async throws -> Purchases {
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        guard let key = Self.apiKey else { throw CubbiStoreError.unconfigured }
        if !Purchases.isConfigured { Purchases.configure(withAPIKey: key, appUserID: scope.accountID) }
        let sdk = Purchases.shared
        if sdk.appUserID != scope.accountID { _ = try await sdk.logIn(scope.accountID) }
        guard sdk.appUserID == scope.accountID else { throw CubbiStoreError.sessionChanged }
        activeScope = scope
        try await assertCurrent(api, scope: scope)
        return sdk
    }

    private func assertCurrent(_ api: APIClient, scope: StoreSessionScope) async throws {
        try Task.checkCancellation()
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        guard activeScope == scope, Purchases.isConfigured, Purchases.shared.appUserID == scope.accountID else { throw CubbiStoreError.sessionChanged }
    }

    private func acquire() async {
        if !locked { locked = true; return }
        await withCheckedContinuation { waiters.append($0) }
    }

    private func release() {
        if waiters.isEmpty { locked = false } else { waiters.removeFirst().resume() }
    }

    private nonisolated static func trialDays(_ product: StoreProduct) -> Int? {
        guard let discount = product.introductoryDiscount, discount.price == .zero else { return nil }
        let duration = discount.subscriptionPeriod
        let units = duration.value * max(1, discount.numberOfPeriods)
        guard units > 0 else { return nil }
        switch duration.unit {
        case .day: return units
        case .week: return units * 7
        case .month: return units * 30
        case .year: return units * 365
        @unknown default: return nil
        }
    }
}
