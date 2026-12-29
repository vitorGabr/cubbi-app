import CubbiCore
import Foundation

enum LegacyExpoMigrationAppConfiguration {
    static func verifiedMigration(baseURL: URL, bundle: Bundle = .main) -> LegacyExpoSessionMigration? {
        #if targetEnvironment(simulator)
        return nil
        #else
        guard enabled("CubbiLegacySessionMigrationVerified", bundle: bundle),
              enabled("CubbiLegacyPreviousOriginVerified", bundle: bundle),
              let applicationID = bundle.bundleIdentifier,
              let teamID = bundle.object(forInfoDictionaryKey: "CubbiLegacyMigrationTeamID") as? String,
              let previousOrigin = bundle.object(forInfoDictionaryKey: "CubbiLegacyPreviousAPIOrigin") as? String else { return nil }
        let profile: Data?
        if let url = bundle.url(forResource: "embedded", withExtension: "mobileprovision") {
            guard let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize,
                  size > 0, size <= 4 * 1_024 * 1_024,
                  let content = try? Data(contentsOf: url) else { return nil }
            profile = content
        } else {
            profile = nil
        }
        guard let configuration = LegacyExpoMigrationConfiguration(
            explicitlyEnabled: true, previousInstallationOriginVerified: true, physicalDevice: true,
            applicationID: applicationID, signingTeamID: teamID, previousOrigin: previousOrigin,
            nativeBaseURL: baseURL, embeddedProfile: profile,
            verifiedProductionStoreArchive: enabled("CubbiLegacyStoreArchiveVerified", bundle: bundle)
        ) else { return nil }
        return LegacyExpoSessionMigration(configuration: configuration)
        #endif
    }

    private static func enabled(_ key: String, bundle: Bundle) -> Bool {
        if let value = bundle.object(forInfoDictionaryKey: key) as? Bool { return value }
        guard let value = bundle.object(forInfoDictionaryKey: key) as? String else { return false }
        return value == "YES" || value == "true"
    }
}
