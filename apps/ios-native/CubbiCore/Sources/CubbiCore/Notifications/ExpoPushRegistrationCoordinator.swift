import Foundation

public struct PushAccountScope: Equatable, Hashable, Sendable {
    public let accountID: String
    public let generation: UInt64

    public init(accountID: String, generation: UInt64) {
        self.accountID = accountID
        self.generation = generation
    }
}

public struct PushRegistrationReceipt: Equatable, Sendable {
    public let deviceID: String
    public let confirmedAt: Date
}

public actor ExpoPushRegistrationCoordinator {
    private struct RegistrationRequest: Equatable, Sendable {
        let scope: PushAccountScope
        let nativeToken: Data
        let language: AppLanguage
    }

    private let api: APIClient
    private let broker: any ExpoPushTokenIssuing
    private let identity: any ExpoInstallationIdentityProviding
    private let legacy: any LegacyExpoPushRegistrationReading
    private let ownerStorage: any SecureValueStore
    private let deviceService: PushDeviceService
    private let ownerKey = "active-registration-owner"
    private let ttl: TimeInterval = 7 * 24 * 60 * 60
    private var retiring = Set<PushAccountScope>()
    private var operation: (id: UUID, request: RegistrationRequest, task: Task<PushRegistrationReceipt, Error>)?
    private var lastConfirmed: (request: RegistrationRequest, receipt: PushRegistrationReceipt)?

    public init(
        api: APIClient, compatibility: ExpoPushCompatibility,
        identity: any ExpoInstallationIdentityProviding = KeychainExpoInstallationIdentity(),
        legacy: any LegacyExpoPushRegistrationReading = KeychainLegacyExpoPushRegistrationReader(),
        ownerStorage: any SecureValueStore = KeychainValueStore(service: "com.ondeta.native.push-ownership"),
        deviceStorage: any SecureValueStore = KeychainValueStore(service: "com.ondeta.native.push-devices")
    ) {
        self.api = api
        self.broker = ExpoPushTokenBroker(compatibility: compatibility)
        self.identity = identity
        self.legacy = legacy
        self.ownerStorage = ownerStorage
        self.deviceService = PushDeviceService(api: api, storage: deviceStorage)
    }

    init(api: APIClient, broker: any ExpoPushTokenIssuing,
         identity: any ExpoInstallationIdentityProviding,
         legacy: any LegacyExpoPushRegistrationReading,
         ownerStorage: any SecureValueStore, deviceStorage: any SecureValueStore) {
        self.api = api
        self.broker = broker
        self.identity = identity
        self.legacy = legacy
        self.ownerStorage = ownerStorage
        self.deviceService = PushDeviceService(api: api, storage: deviceStorage)
    }

    public func prepareActivation(scope: PushAccountScope) async throws {
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        retiring = Set(retiring.filter { $0.generation == scope.generation })
        guard !retiring.contains(scope) else { throw PushCompatibilityError.accountRetiring }
        try checkOwner(scope)
        try await deviceService.validateRegistrationState(accountID: scope.accountID, generation: scope.generation)
    }

    public func synchronize(nativeToken: Data, scope: PushAccountScope, language: AppLanguage,
                            now: Date = Date()) async throws -> PushRegistrationReceipt {
        guard !nativeToken.isEmpty, nativeToken.count <= 256 else { throw PushCompatibilityError.invalidNativeToken }
        try await prepareActivation(scope: scope)
        let request = RegistrationRequest(scope: scope, nativeToken: nativeToken, language: language)
        while let existing = operation {
            if existing.request == request {
                let receipt = try await existing.task.value
                try await prepareActivation(scope: scope)
                return receipt
            }
            _ = try? await existing.task.value
            if operation?.id == existing.id { operation = nil }
            try await prepareActivation(scope: scope)
        }
        if let lastConfirmed, lastConfirmed.request == request {
            let age = now.timeIntervalSince(lastConfirmed.receipt.confirmedAt)
            if age >= 0, age < ttl { return lastConfirmed.receipt }
        }
        lastConfirmed = nil
        let id = UUID()
        let task = Task { try await self.performRegistration(request: request, now: now) }
        operation = (id, request, task)
        defer { if operation?.id == id { operation = nil } }
        let receipt = try await task.value
        try await prepareActivation(scope: scope)
        return receipt
    }

    private func performRegistration(request: RegistrationRequest, now: Date) async throws -> PushRegistrationReceipt {
        let scope = request.scope
        try await prepareActivation(scope: scope)
        try await adoptLegacyIfPresent(scope)
        let installation = try identity.installationID()
        let token = try await broker.issue(nativeToken: request.nativeToken, installationID: installation)
        try await prepareActivation(scope: scope)
        try ownerStorage.write(scope.accountID, key: ownerKey)
        let result = try await deviceService.register(expoToken: token, language: request.language,
                                                       accountID: scope.accountID, generation: scope.generation)
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        guard !retiring.contains(scope) else { throw PushCompatibilityError.accountRetiring }
        let receipt = PushRegistrationReceipt(deviceID: result.id, confirmedAt: now)
        lastConfirmed = (request, receipt)
        return receipt
    }

    public func revokeBeforeSignOut(scope: PushAccountScope) async throws {
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        retiring.insert(scope)
        if let existing = operation, existing.request.scope == scope {
            _ = try? await existing.task.value
        }
        if lastConfirmed?.request.scope == scope { lastConfirmed = nil }
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        guard try ownerStorage.read(key: ownerKey).map({ $0 == scope.accountID }) ?? true else {
            throw PushCompatibilityError.priorAccountUnrevoked
        }
        try await adoptLegacyIfPresent(scope)
        try await deviceService.unregisterBeforeSignOut(accountID: scope.accountID, generation: scope.generation)
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        if try ownerStorage.read(key: ownerKey) == scope.accountID {
            try ownerStorage.remove(key: ownerKey)
        }
    }

    public func deactivateWithoutRevocation(scope: PushAccountScope) {
        retiring.insert(scope)
        if lastConfirmed?.request.scope == scope { lastConfirmed = nil }
    }

    private func checkOwner(_ scope: PushAccountScope) throws {
        if let existing = try ownerStorage.read(key: ownerKey), existing != scope.accountID {
            throw PushCompatibilityError.priorAccountUnrevoked
        }
    }

    private func adoptLegacyIfPresent(_ scope: PushAccountScope) async throws {
        try checkOwner(scope)
        let legacyDevice = try legacy.deviceID(accountID: scope.accountID)
        if let legacyDevice {
            try ownerStorage.write(scope.accountID, key: ownerKey)
            try await deviceService.adoptLegacyRegistration(deviceID: legacyDevice, accountID: scope.accountID,
                                                            generation: scope.generation)
        }
    }
}
