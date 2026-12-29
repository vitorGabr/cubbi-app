import Foundation

public struct RegisteredPushDevice: Decodable, Sendable, Equatable {
    public let id: String
    public let token: String
    public let platform: String
    public let active: Bool
    public let lastSeenAt: String
    public let createdAt: String
    public let updatedAt: String
}

public struct ExpoPushToken: Equatable, Sendable {
    public let value: String

    public init?(_ source: String) {
        guard source.utf8.count <= 255, source.hasSuffix("]") else { return nil }
        let prefix: String
        if source.hasPrefix("ExpoPushToken[") { prefix = "ExpoPushToken[" }
        else if source.hasPrefix("ExponentPushToken[") { prefix = "ExponentPushToken[" }
        else { return nil }
        let content = source.dropFirst(prefix.count).dropLast()
        guard !content.isEmpty, content.utf8.allSatisfy({ (33...126).contains($0) && $0 != 93 })
        else { return nil }
        value = source
    }
}

public actor PushDeviceService {
    private let api: APIClient
    private let storage: any SecureValueStore
    private struct AccountScope: Hashable, Sendable {
        let owner: String
        let generation: UInt64
    }
    private var retiringScopes: Set<AccountScope> = []
    private var inFlight: (id: UUID, owner: String, generation: UInt64, token: ExpoPushToken,
                           language: AppLanguage, task: Task<RegisteredPushDevice, Error>)?

    public init(api: APIClient, storage: any SecureValueStore = KeychainValueStore(service: "com.ondeta.native.push-devices")) {
        self.api = api
        self.storage = storage
    }

    public func register(expoToken: ExpoPushToken, language: AppLanguage, accountID: String,
                         generation: UInt64) async throws -> RegisteredPushDevice {
        let scope = AccountScope(owner: accountID, generation: generation)
        try await api.validateSession(accountID: accountID, generation: generation)
        retiringScopes = Set(retiringScopes.filter { $0.generation == generation })
        guard !retiringScopes.contains(scope) else { throw APIError.noSession }
        while let existing = inFlight {
            if existing.owner == accountID, existing.generation == generation,
               existing.token == expoToken, existing.language == language {
                let current = try await existing.task.value
                try await api.validateSession(accountID: accountID, generation: generation)
                return current
            }
            if existing.owner != accountID || existing.generation != generation { existing.task.cancel() }
            _ = try? await existing.task.value
            if inFlight?.id == existing.id { inFlight = nil }
            try await api.validateSession(accountID: accountID, generation: generation)
            guard !retiringScopes.contains(scope) else { throw APIError.noSession }
        }
        let id = UUID()
        let task = Task {
            try await self.registerCurrent(expoToken: expoToken, language: language, accountID: accountID, generation: generation)
        }
        inFlight = (id, accountID, generation, expoToken, language, task)
        defer { if inFlight?.id == id { inFlight = nil } }
        let result = try await task.value
        try await api.validateSession(accountID: accountID, generation: generation)
        return result
    }

    private func registerCurrent(expoToken: ExpoPushToken, language: AppLanguage, accountID: String,
                                 generation: UInt64) async throws -> RegisteredPushDevice {
        let result: RegisteredPushDevice = try await api.request(
            .post, path: "/me/push-devices",
            body: Registration(token: expoToken.value, platform: "ios", locale: language.rawValue),
            expectedGeneration: generation
        )
        try await api.validateSession(accountID: accountID, generation: generation)
        guard result.platform == "ios", result.active, UUID(uuidString: result.id) != nil, result.token == expoToken.value else {
            throw APIError(statusCode: 0, code: "invalid-response", message: "Invalid notification registration")
        }
        try storage.write(result.id, key: accountID)
        return result
    }

    public func unregisterBeforeSignOut(accountID: String, generation: UInt64) async throws {
        try await api.validateSession(accountID: accountID, generation: generation)
        retiringScopes.insert(.init(owner: accountID, generation: generation))
        if let inFlight, inFlight.owner == accountID, inFlight.generation == generation {
            _ = try? await inFlight.task.value
        }
        try await api.validateSession(accountID: accountID, generation: generation)
        guard let deviceID = try storage.read(key: accountID) else { return }
        guard UUID(uuidString: deviceID) != nil else {
            throw APIError(statusCode: 0, code: "invalid-push-device-id", message: "Invalid notification registration")
        }
        do {
            try await api.requestVoid(.delete, path: "/me/push-devices/\(deviceID)", expectedGeneration: generation)
        } catch let error as APIError where error.statusCode == 404 {
        }
        try await api.validateSession(accountID: accountID, generation: generation)
        try storage.remove(key: accountID)
    }

    private struct Registration: Encodable, Sendable {
        let token: String
        let platform: String
        let locale: String
    }
}
