import Foundation
#if canImport(Security)
import Security
#endif

public protocol ExpoInstallationIdentityProviding: Sendable {
    func installationID() throws -> UUID
}

public protocol LegacyExpoPushRegistrationReading: Sendable {
    func deviceID(accountID: String) throws -> String?
}

public struct KeychainExpoInstallationIdentity: ExpoInstallationIdentityProviding, Sendable {
    public init() {}

    public func installationID() throws -> UUID {
        #if canImport(Security)
        let key = "EXDeviceInstallationUUIDKey"
        let encoded = Data(key.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: ExpoPushCompatibility.cubbiApplicationID,
            kSecAttrAccount as String: encoded,
            kSecAttrGeneric as String: encoded
        ]
        if let existing = try read(query) { return existing }
        let legacy = UserDefaults.standard.string(forKey: key)
        let identifier = legacy.flatMap(UUID.init(uuidString:)) ?? UUID()
        let attributes: [String: Any] = [
            kSecValueData as String: Data(identifier.uuidString.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        let status = SecItemAdd(query.merging(attributes) { _, new in new } as CFDictionary, nil)
        if status == errSecDuplicateItem, let existing = try read(query) { return existing }
        guard status == errSecSuccess else { throw PushCompatibilityError.unsafeRegistrationState }
        return identifier
        #else
        throw PushCompatibilityError.disabled
        #endif
    }

    #if canImport(Security)
    private func read(_ query: [String: Any]) throws -> UUID? {
        var request = query
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let result = SecItemCopyMatching(request as CFDictionary, &item)
        if result == errSecItemNotFound { return nil }
        guard result == errSecSuccess, let bytes = item as? Data,
              let raw = String(data: bytes, encoding: .utf8),
              let id = UUID(uuidString: raw) else {
            throw PushCompatibilityError.invalidInstallationIdentity
        }
        return id
    }
    #endif
}

public struct KeychainLegacyExpoPushRegistrationReader: LegacyExpoPushRegistrationReading, Sendable {
    public init() {}

    public func deviceID(accountID: String) throws -> String? {
        #if canImport(Security)
        let key = Data("onde-ta.push-device.\(accountID)".utf8)
        for service in ["app:no-auth", "app"] {
            let query: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccount as String: key,
                kSecAttrGeneric as String: key,
                kSecReturnData as String: true,
                kSecMatchLimit as String: kSecMatchLimitOne
            ]
            var item: CFTypeRef?
            let status = SecItemCopyMatching(query as CFDictionary, &item)
            if status == errSecItemNotFound { continue }
            guard status == errSecSuccess, let data = item as? Data,
                  let identifier = String(data: data, encoding: .utf8) else {
                throw PushCompatibilityError.unsafeRegistrationState
            }
            if identifier.isEmpty { return nil }
            guard UUID(uuidString: identifier) != nil else { throw PushCompatibilityError.unsafeRegistrationState }
            return identifier
        }
        return nil
        #else
        throw PushCompatibilityError.disabled
        #endif
    }
}
