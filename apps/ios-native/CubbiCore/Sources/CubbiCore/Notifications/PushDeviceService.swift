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
                guard !retiringScopes.contains(scope) else { throw PushCompatibilityError.accountRetiring }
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
        guard !retiringScopes.contains(scope) else { throw PushCompatibilityError.accountRetiring }
        return result
    }

    func validateRegistrationState(accountID: String, generation: UInt64) async throws {
        try await api.validateSession(accountID: accountID, generation: generation)
        if let inFlight, inFlight.owner == accountID, inFlight.generation == generation { return }
        guard try storage.read(key: uncertainKey(accountID)) == nil else {
            throw PushCompatibilityError.registrationUncertain
        }
    }

    public func adoptLegacyRegistration(deviceID: String?, accountID: String, generation: UInt64) async throws {
        try await api.validateSession(accountID: accountID, generation: generation)
        guard let deviceID else { return }
        guard let uuid = UUID(uuidString: deviceID) else { throw PushCompatibilityError.unsafeRegistrationState }
        let normalizedDeviceID = uuid.uuidString.lowercased()
        let importKey = "legacy-imported:" + accountID
        if try storage.read(key: importKey) == normalizedDeviceID { return }
        var ids = try knownDeviceIDs(accountID: accountID)
        ids.insert(normalizedDeviceID)
        try storeDeviceIDs(ids, accountID: accountID)
        try storage.write(normalizedDeviceID, key: importKey)
    }

    private func registerCurrent(expoToken: ExpoPushToken, language: AppLanguage, accountID: String,
                                 generation: UInt64) async throws -> RegisteredPushDevice {
        try await api.validateSession(accountID: accountID, generation: generation)
        guard !retiringScopes.contains(.init(owner: accountID, generation: generation)) else {
            throw PushCompatibilityError.accountRetiring
        }
        let pendingKey = uncertainKey(accountID)
        guard try storage.read(key: pendingKey) == nil else { throw PushCompatibilityError.registrationUncertain }
        var known = try knownDeviceIDs(accountID: accountID)
        try storage.write("pending", key: pendingKey)
        let result: RegisteredPushDevice
        do {
            result = try await api.request(
                .post, path: "/me/push-devices",
                body: Registration(token: expoToken.value, platform: "ios", locale: language.rawValue),
                expectedGeneration: generation
            )
        } catch let error as APIError where [400, 403, 404, 422, 429].contains(error.statusCode) {
            try storage.remove(key: pendingKey)
            throw error
        } catch {
            throw PushCompatibilityError.registrationUncertain
        }
        try await api.validateSession(accountID: accountID, generation: generation)
        guard result.platform == "ios", result.active, let uuid = UUID(uuidString: result.id), result.token == expoToken.value else {
            throw PushCompatibilityError.registrationUncertain
        }
        let currentID = uuid.uuidString.lowercased()
        known.insert(currentID)
        do {
            try storeDeviceIDs(known, accountID: accountID)
            try storage.remove(key: pendingKey)
        } catch {
            do {
                try await deleteDevice(currentID, accountID: accountID, generation: generation)
                known.remove(currentID)
                try storeDeviceIDs(known, accountID: accountID)
                try storage.remove(key: pendingKey)
            } catch {
                throw PushCompatibilityError.registrationUncertain
            }
            throw PushCompatibilityError.unsafeRegistrationState
        }
        for previous in known.sorted() where previous != currentID {
            try await deleteDevice(previous, accountID: accountID, generation: generation)
            known.remove(previous)
            try storeDeviceIDs(known, accountID: accountID)
        }
        return result
    }

    public func unregisterBeforeSignOut(accountID: String, generation: UInt64) async throws {
        try await api.validateSession(accountID: accountID, generation: generation)
        retiringScopes.insert(.init(owner: accountID, generation: generation))
        if let inFlight, inFlight.owner == accountID, inFlight.generation == generation {
            _ = try? await inFlight.task.value
        }
        try await api.validateSession(accountID: accountID, generation: generation)
        var remaining = try knownDeviceIDs(accountID: accountID)
        var firstError: (any Error)?
        for deviceID in remaining.sorted() {
            do {
                try await deleteDevice(deviceID, accountID: accountID, generation: generation)
                remaining.remove(deviceID)
                try storeDeviceIDs(remaining, accountID: accountID)
            } catch {
                if firstError == nil { firstError = error }
            }
        }
        if let firstError { throw firstError }
        if try storage.read(key: uncertainKey(accountID)) != nil {
            throw PushCompatibilityError.registrationUncertain
        }
    }

    private func uncertainKey(_ accountID: String) -> String { "uncertain:" + accountID }

    private func knownDeviceIDs(accountID: String) throws -> Set<String> {
        guard let raw = try storage.read(key: accountID) else { return [] }
        let ids: Set<String>
        if UUID(uuidString: raw) != nil {
            ids = [raw]
        } else {
            guard let values = try? JSONDecoder().decode([String].self, from: Data(raw.utf8)) else {
                throw PushCompatibilityError.unsafeRegistrationState
            }
            ids = Set(values)
        }
        let normalized = ids.compactMap { UUID(uuidString: $0)?.uuidString.lowercased() }
        guard normalized.count == ids.count else { throw PushCompatibilityError.unsafeRegistrationState }
        return Set(normalized)
    }

    private func storeDeviceIDs(_ ids: Set<String>, accountID: String) throws {
        if let single = ids.first, ids.count == 1 {
            try storage.write(single, key: accountID)
        } else if ids.isEmpty {
            try storage.remove(key: accountID)
        } else {
            let raw = String(decoding: try JSONEncoder().encode(ids.sorted()), as: UTF8.self)
            try storage.write(raw, key: accountID)
        }
    }

    private func deleteDevice(_ deviceID: String, accountID: String, generation: UInt64) async throws {
        guard UUID(uuidString: deviceID) != nil else { throw PushCompatibilityError.unsafeRegistrationState }
        try await api.validateSession(accountID: accountID, generation: generation)
        do {
            try await api.requestVoid(.delete, path: "/me/push-devices/\(deviceID)", expectedGeneration: generation)
        } catch let error as APIError where error.statusCode == 404 {
        }
        try await api.validateSession(accountID: accountID, generation: generation)
    }

    private struct Registration: Encodable, Sendable {
        let token: String
        let platform: String
        let locale: String
    }
}
