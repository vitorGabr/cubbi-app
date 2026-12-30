import Foundation
#if canImport(Security)
import Security
#endif

public enum LegacyPreferenceKey: String, Sendable {
    case theme = "onde-ta.theme-preference"
    case language = "onde-ta.locale-preference"
    case dismissedVersion = "app_update_dismissed_version"
}

public enum LegacyPreferenceReader {
    public static func read(_ key: LegacyPreferenceKey) -> String? {
        #if canImport(Security)
        let encoded = Data(key.rawValue.utf8)
        for service in ["app:no-auth", "app"] {
            let query: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccount as String: encoded,
                kSecAttrGeneric as String: encoded,
                kSecReturnData as String: true,
                kSecMatchLimit as String: kSecMatchLimitOne
            ]
            var result: CFTypeRef?
            if SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
               let data = result as? Data, let value = String(data: data, encoding: .utf8) {
                return value
            }
        }
        #endif
        return nil
    }
}
