import Foundation
#if canImport(Security)
import Security
#endif

public struct KeychainSessionStore: SessionStore, LegacySessionImportAdmission, Sendable {
    private static let mutationGate = LegacySessionMutationGate()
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
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile || error.code == .fileNoSuchFile {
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

    private var legacySealQuery: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service + ".legacy-import",
            kSecAttrAccount as String: account
        ]
    }

    private func legacySealURL() throws -> URL {
        try markerURL().appendingPathExtension("legacy-import-closed")
    }

    private func legacyFileSeal() throws -> Data? {
        do {
            return try Data(contentsOf: legacySealURL())
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile || error.code == .fileNoSuchFile {
            return nil
        }
    }

    private func legacyKeychainSeal() throws -> Data? {
        var request = legacySealQuery
        request[kSecReturnData as String] = true
        request[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(request as CFDictionary, &item)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = item as? Data else {
            throw KeychainStoreError(status: status)
        }
        return data
    }

    private func writeLegacyFileSeal(_ value: Data) throws {
        let url = try legacySealURL()
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try value.write(to: url, options: .atomic)
    }

    private func addLegacyKeychainSeal(_ value: Data) -> OSStatus {
        var request = legacySealQuery
        request[kSecValueData as String] = value
        request[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        return SecItemAdd(request as CFDictionary, nil)
    }

    private func closeLegacyImport() throws {
        let closed = Data("closed".utf8)
        let alreadyFileClosed = (try? legacyFileSeal()) == closed
        let alreadyKeychainClosed = (try? legacyKeychainSeal()) == closed
        if alreadyFileClosed && alreadyKeychainClosed { return }

        var fileClosed = alreadyFileClosed
        if !fileClosed {
            do {
                try writeLegacyFileSeal(closed)
                fileClosed = true
            } catch {}
        }
        var keychainClosed = alreadyKeychainClosed
        if !keychainClosed {
            let update = SecItemUpdate(legacySealQuery as CFDictionary,
                                       [kSecValueData as String: closed] as CFDictionary)
            if update == errSecSuccess {
                keychainClosed = true
            } else if update == errSecItemNotFound {
                let added = addLegacyKeychainSeal(closed)
                keychainClosed = added == errSecSuccess
                if added == errSecDuplicateItem {
                    keychainClosed = SecItemUpdate(legacySealQuery as CFDictionary,
                        [kSecValueData as String: closed] as CFDictionary) == errSecSuccess
                }
            }
        }
        guard fileClosed || keychainClosed else { throw LegacyExpoMigrationError.invalidLegacyData }
    }

    public func claimLegacySessionImport() throws -> UUID? {
        Self.mutationGate.lock.lock()
        defer { Self.mutationGate.lock.unlock() }
        guard try !hasRevocationMarker(), try legacyFileSeal() == nil,
              try legacyKeychainSeal() == nil, try load() == nil else { return nil }
        let claim = UUID()
        let value = Data(claim.uuidString.utf8)
        let status = addLegacyKeychainSeal(value)
        if status == errSecDuplicateItem { return nil }
        guard status == errSecSuccess else { throw KeychainStoreError(status: status) }
        try writeLegacyFileSeal(value)
        return claim
    }

    public func commitLegacySessionImport(_ state: StoredAuthState, claim: UUID) throws -> Bool {
        Self.mutationGate.lock.lock()
        defer { Self.mutationGate.lock.unlock() }
        let expected = Data(claim.uuidString.utf8)
        guard try !hasRevocationMarker(), try legacyFileSeal() == expected,
              try legacyKeychainSeal() == expected, try load() == nil else { return false }
        try save(state)
        return true
    }

    public func load() throws -> StoredAuthState? {
        Self.mutationGate.lock.lock()
        defer { Self.mutationGate.lock.unlock() }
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
        Self.mutationGate.lock.lock()
        defer { Self.mutationGate.lock.unlock() }
        let data = try JSONEncoder().encode(state)
        try closeLegacyImport()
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
        Self.mutationGate.lock.lock()
        defer { Self.mutationGate.lock.unlock() }
        var markerFailure: (any Error)?
        do { try closeLegacyImport() } catch { markerFailure = error }
        do {
            try markRevoked()
        } catch {
            if markerFailure == nil { markerFailure = error }
        }
        let result = SecItemDelete(query as CFDictionary)
        guard result == errSecSuccess || result == errSecItemNotFound else {
            if let markerFailure { throw markerFailure }
            throw KeychainStoreError(status: result)
        }
        if let markerFailure { throw markerFailure }
    }
    #else
    public func claimLegacySessionImport() throws -> UUID? { nil }
    public func commitLegacySessionImport(_ state: StoredAuthState, claim: UUID) throws -> Bool { false }
    public func load() throws -> StoredAuthState? { throw KeychainStoreError(status: -1) }
    public func save(_ state: StoredAuthState) throws { throw KeychainStoreError(status: -1) }
    public func clear() throws { throw KeychainStoreError(status: -1) }
    #endif
}

public struct KeychainStoreError: LocalizedError, Sendable {
    public let status: Int32
    public var errorDescription: String? { "Secure session storage is unavailable" }
}

private final class LegacySessionMutationGate: @unchecked Sendable {
    let lock = NSRecursiveLock()
}
