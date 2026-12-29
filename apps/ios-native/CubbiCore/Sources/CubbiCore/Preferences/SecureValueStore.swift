import Foundation
#if canImport(Security)
import Security
#endif

public protocol SecureValueStore: Sendable {
    func read(key: String) throws -> String?
    func write(_ value: String, key: String) throws
    func remove(key: String) throws
}

public struct KeychainValueStore: SecureValueStore, Sendable {
    private let service: String

    public init(service: String) {
        self.service = service
    }

    #if canImport(Security)
    private func query(key: String) -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key
        ]
    }

    public func read(key: String) throws -> String? {
        var request = query(key: key)
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let result = SecItemCopyMatching(request as CFDictionary, &item)
        if result == errSecItemNotFound { return nil }
        guard result == errSecSuccess, let data = item as? Data,
              let value = String(data: data, encoding: .utf8) else {
            throw KeychainStoreError(status: result)
        }
        return value
    }

    public func write(_ value: String, key: String) throws {
        let request = query(key: key)
        let attributes: [String: Any] = [
            kSecValueData as String: Data(value.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        let result = SecItemUpdate(request as CFDictionary, attributes as CFDictionary)
        if result == errSecSuccess { return }
        guard result == errSecItemNotFound else { throw KeychainStoreError(status: result) }
        let status = SecItemAdd(request.merging(attributes) { _, new in new } as CFDictionary, nil)
        guard status == errSecSuccess else { throw KeychainStoreError(status: status) }
    }

    public func remove(key: String) throws {
        let result = SecItemDelete(query(key: key) as CFDictionary)
        guard result == errSecSuccess || result == errSecItemNotFound else {
            throw KeychainStoreError(status: result)
        }
    }
    #else
    public func read(key: String) throws -> String? { throw KeychainStoreError(status: -1) }
    public func write(_ value: String, key: String) throws { throw KeychainStoreError(status: -1) }
    public func remove(key: String) throws { throw KeychainStoreError(status: -1) }
    #endif
}

public actor PendingInviteStore {
    private let storage: any SecureValueStore
    private let key = "pending"

    public init(storage: any SecureValueStore = KeychainValueStore(service: "com.ondeta.native.invites")) {
        self.storage = storage
    }

    public func save(code: String) throws {
        guard let code = DeepLink.inviteCode(code) else {
            throw APIError(statusCode: 400, code: "invalid-invite-code", message: "Invalid invite code")
        }
        try storage.write(code, key: key)
    }

    public func peek() throws -> String? {
        guard let value = try storage.read(key: key) else { return nil }
        guard let code = DeepLink.inviteCode(value) else {
            try storage.remove(key: key)
            return nil
        }
        return code
    }

    @discardableResult
    public func consume(expected code: String) throws -> Bool {
        guard let expected = DeepLink.inviteCode(code), try peek() == expected else { return false }
        try storage.remove(key: key)
        return true
    }

    public func clear() throws { try storage.remove(key: key) }
}
