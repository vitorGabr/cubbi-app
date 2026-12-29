import Foundation
#if canImport(Security)
import Security
#endif

public struct KeychainSessionStore: SessionStore, Sendable {
    private let service: String
    private let account: String

    public init(service: String = "com.ondeta.native.session", account: String = "active-account") {
        self.service = service
        self.account = account
    }

    #if canImport(Security)
    private var query: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
    }

    private func markerURL() throws -> URL {
        let folder = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                                 appropriateFor: nil, create: true)
            .appendingPathComponent("CubbiSessionRevocations", isDirectory: true)
        let filename = Data("\(service)\u{0}\(account)".utf8).base64EncodedString()
            .replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "=", with: "")
        return folder.appendingPathComponent(filename)
    }

    private func hasRevocationMarker() throws -> Bool {
        do {
            _ = try Data(contentsOf: markerURL())
            return true
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            return false
        }
    }

    private func markRevoked() throws {
        let marker = try markerURL()
        try FileManager.default.createDirectory(at: marker.deletingLastPathComponent(),
                                                withIntermediateDirectories: true)
        try Data([1]).write(to: marker, options: .atomic)
    }

    private func unmarkRevoked() throws {
        do {
            try FileManager.default.removeItem(at: markerURL())
        } catch let error as CocoaError where error.code == .fileNoSuchFile || error.code == .fileReadNoSuchFile {
            return
        }
    }

    public func load() throws -> StoredAuthState? {
        guard try !hasRevocationMarker() else { return nil }
        var request = query
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let result = SecItemCopyMatching(request as CFDictionary, &item)
        if result == errSecItemNotFound { return nil }
        guard result == errSecSuccess, let bytes = item as? Data else {
            throw KeychainStoreError(status: result)
        }
        return try JSONDecoder().decode(StoredAuthState.self, from: bytes)
    }

    public func save(_ state: StoredAuthState) throws {
        let data = try JSONEncoder().encode(state)
        try markRevoked()
        let attributes = [
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ] as [String: Any]
        let result = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        if result != errSecSuccess {
            guard result == errSecItemNotFound else { throw KeychainStoreError(status: result) }
            let add = SecItemAdd(query.merging(attributes) { _, new in new } as CFDictionary, nil)
            guard add == errSecSuccess else { throw KeychainStoreError(status: add) }
        }
        try unmarkRevoked()
    }

    public func clear() throws {
        var markerFailure: (any Error)?
        do {
            try markRevoked()
        } catch {
            markerFailure = error
        }
        let result = SecItemDelete(query as CFDictionary)
        guard result == errSecSuccess || result == errSecItemNotFound else {
            if let markerFailure { throw markerFailure }
            throw KeychainStoreError(status: result)
        }
    }
    #else
    public func load() throws -> StoredAuthState? { throw KeychainStoreError(status: -1) }
    public func save(_ state: StoredAuthState) throws { throw KeychainStoreError(status: -1) }
    public func clear() throws { throw KeychainStoreError(status: -1) }
    #endif
}

public struct KeychainStoreError: LocalizedError, Sendable {
    public let status: Int32
    public var errorDescription: String? { "Secure session storage is unavailable" }
}
