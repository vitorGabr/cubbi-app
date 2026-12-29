import Foundation
#if canImport(Security)
import Security
#endif

public struct LegacyExpoMigrationConfiguration: Sendable {
    public static let productionOrigin = "https://api.cubbi.site"
    public static let appIdentifier = "com.ondeta"
    public let teamID: String
    public let origin: String

    public init?(
        explicitlyEnabled: Bool, previousInstallationOriginVerified: Bool, physicalDevice: Bool,
        applicationID: String, signingTeamID: String, previousOrigin: String,
        nativeBaseURL: URL, embeddedProfile: Data?, verifiedProductionStoreArchive: Bool,
        now: Date = Date()
    ) {
        guard explicitlyEnabled, previousInstallationOriginVerified, physicalDevice,
              applicationID == Self.appIdentifier, signingTeamID.utf8.count == 10,
              signingTeamID.utf8.allSatisfy({ (48...57).contains($0) || (65...90).contains($0) }),
              Self.validatedOrigin(URL(string: previousOrigin)) == Self.productionOrigin,
              Self.validatedOrigin(nativeBaseURL) == Self.productionOrigin else { return nil }

        if let embeddedProfile {
            guard Self.profileMatches(embeddedProfile, teamID: signingTeamID,
                                      applicationID: applicationID, now: now) else { return nil }
        } else {
            guard verifiedProductionStoreArchive else { return nil }
        }

        teamID = signingTeamID
        origin = Self.productionOrigin
    }

    func matches(baseURL: URL) -> Bool {
        Self.validatedOrigin(baseURL) == origin
    }

    private static func validatedOrigin(_ url: URL?) -> String? {
        guard let url, url.scheme == "https", url.host == "api.cubbi.site",
              url.port == nil, url.user == nil, url.password == nil,
              url.path.isEmpty || url.path == "/", url.query == nil, url.fragment == nil else { return nil }
        return productionOrigin
    }

    private static func profileMatches(_ data: Data, teamID: String, applicationID: String, now: Date) -> Bool {
        guard data.count <= 4 * 1_024 * 1_024,
              let start = data.range(of: Data("<?xml".utf8)),
              let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex),
              start.lowerBound < end.lowerBound,
              let plist = try? PropertyListSerialization.propertyList(from: Data(data[start.lowerBound..<end.upperBound]), format: nil),
              let fields = plist as? [String: Any],
              let entitlements = fields["Entitlements"] as? [String: Any],
              let teams = fields["TeamIdentifier"] as? [String], teams == [teamID],
              let identifier = entitlements["application-identifier"] as? String,
              identifier == "\(teamID).\(applicationID)",
              let expiration = fields["ExpirationDate"] as? Date, expiration > now else { return false }
        if let entitlementTeam = entitlements["com.apple.developer.team-identifier"] as? String,
           entitlementTeam != teamID { return false }
        return true
    }
}

public protocol LegacySessionImportAdmission: Sendable {
    func claimLegacySessionImport() throws -> UUID?
    func commitLegacySessionImport(_ state: StoredAuthState, claim: UUID) throws -> Bool
}

protocol LegacyExpoSecureValueReading: Sendable {
    func read(key: String) throws -> String?
}

struct KeychainLegacyExpoSecureValues: LegacyExpoSecureValueReading, Sendable {
    let teamID: String

    func read(key: String) throws -> String? {
        guard key == "onde-ta.query-cache-owner"
                || key.range(of: #"^onde-ta_(cookie|session_data)(\.[01])?(\.[0-9]{1,2})?$"#,
                             options: .regularExpression) != nil else {
            throw LegacyExpoMigrationError.invalidLegacyData
        }
        #if canImport(Security)
        let encoded = Data(key.utf8)
        for service in ["app:no-auth", "app"] {
            let query: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccessGroup as String: "\(teamID).com.ondeta",
                kSecAttrAccount as String: encoded,
                kSecAttrGeneric as String: encoded,
                kSecReturnData as String: true,
                kSecMatchLimit as String: kSecMatchLimitOne
            ]
            var item: CFTypeRef?
            let status = SecItemCopyMatching(query as CFDictionary, &item)
            if status == errSecItemNotFound { continue }
            guard status == errSecSuccess, let bytes = item as? Data,
                  let value = String(data: bytes, encoding: .utf8) else {
                throw LegacyExpoMigrationError.invalidLegacyData
            }
            return value
        }
        return nil
        #else
        throw LegacyExpoMigrationError.invalidLegacyData
        #endif
    }
}

enum LegacyExpoMigrationError: Error, Sendable { case invalidLegacyData }

public struct LegacyExpoSessionMigration: Sendable {
    private let configuration: LegacyExpoMigrationConfiguration
    private let reader: any LegacyExpoSecureValueReading

    public init(configuration: LegacyExpoMigrationConfiguration) {
        self.configuration = configuration
        self.reader = KeychainLegacyExpoSecureValues(teamID: configuration.teamID)
    }

    init(configuration: LegacyExpoMigrationConfiguration, reader: any LegacyExpoSecureValueReading) {
        self.configuration = configuration
        self.reader = reader
    }

    func candidate(baseURL: URL, now: Date = Date()) throws -> StoredAuthState? {
        guard configuration.matches(baseURL: baseURL) else { return nil }
        let origin = configuration.origin
        guard let sessionData = try managedValue(key: "onde-ta_session_data"),
              let cookieData = try managedValue(key: "onde-ta_cookie") else { return nil }
        let session = try JSONDecoder().decode(AuthSession.self, from: Data(sessionData.utf8))
        guard session.isValid(at: now) else { return nil }
        if let cacheOwner = try reader.read(key: "onde-ta.query-cache-owner"),
           cacheOwner != session.user.id { return nil }

        let cookies = try JSONDecoder().decode([String: LegacyCookie].self, from: Data(cookieData.utf8))
        let tokenName = "__Secure-better-auth.session_token"
        guard let legacyToken = cookies[tokenName],
              cookies["better-auth.session_token"] == nil,
              cookies["__Host-better-auth.session_token"] == nil,
              Self.matchesSignedToken(legacyToken.value, session: session) else { return nil }

        let expiration: Date?
        if let expires = legacyToken.expires {
            guard let date = Self.date(expires), date > now else { return nil }
            expiration = date
        } else {
            expiration = nil
        }
        let cookie = SessionCookie(name: tokenName, value: legacyToken.value, expiresAt: expiration,
                                   path: "/", secure: true)
        return StoredAuthState(session: session, cookies: [cookie], origin: origin)
    }

    static func matchesSignedToken(_ value: String, session: AuthSession) -> Bool {
        guard value.utf8.count <= 8_192, !value.isEmpty,
              value.utf8.allSatisfy({ (33...126).contains($0) && $0 != 59 && $0 != 44 && $0 != 34 }),
              let decoded = value.removingPercentEncoding,
              let dot = decoded.lastIndex(of: "."),
              String(decoded[..<dot]) == session.session.token else { return false }
        let signature = String(decoded[decoded.index(after: dot)...])
        return signature.utf8.count == 44 && signature.hasSuffix("=")
            && Data(base64Encoded: signature)?.count == 32
    }

    private struct LegacyCookie: Decodable { let value: String; let expires: String? }

    private static func date(_ raw: String) -> Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let fractional = formatter.date(from: raw)
        formatter.formatOptions = [.withInternetDateTime]
        return fractional ?? formatter.date(from: raw)
    }

    private func managedValue(key: String) throws -> String? {
        guard let value = try reader.read(key: key) else { return nil }
        let prefix = "\u{0001}ba-chunks:"
        guard value.hasPrefix(prefix) else {
            guard !value.isEmpty, value.utf8.count <= 180_000 else { return nil }
            return value
        }
        let parts = value.dropFirst(prefix.count).split(separator: ":", omittingEmptySubsequences: false)
        guard (1...3).contains(parts.count), let count = chunkCount(parts[0]) else { return nil }
        if parts.count == 1 {
            return try readChunks(key: key, slot: nil, count: count)
        }
        guard parts[1] == "0" || parts[1] == "1", let slot = Int(parts[1]) else { return nil }
        let fallback: Int?
        if parts.count == 3 {
            guard let validated = chunkCount(parts[2]) else { return nil }
            fallback = validated
        } else {
            fallback = nil
        }
        if let active = try readChunks(key: key, slot: slot, count: count) { return active }
        guard let fallback else { return nil }
        return try readChunks(key: key, slot: slot == 0 ? 1 : 0, count: fallback)
    }

    private func chunkCount(_ value: Substring) -> Int? {
        guard !value.isEmpty, value.utf8.allSatisfy({ (48...57).contains($0) }),
              let count = Int(value), (1...100).contains(count) else { return nil }
        return count
    }

    private func readChunks(key: String, slot: Int?, count: Int) throws -> String? {
        var result = ""
        for index in 0..<count {
            let chunkKey = slot.map { "\(key).\($0).\(index)" } ?? "\(key).\(index)"
            guard let chunk = try reader.read(key: chunkKey), !chunk.isEmpty,
                  chunk.utf8.count <= 1_800 else { return nil }
            result += chunk
            guard result.utf8.count <= 180_000 else { return nil }
        }
        return result
    }
}
