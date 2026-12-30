import CubbiCore
import Foundation

enum ExpoPushAppConfiguration {
    static func verifiedCompatibility(bundle: Bundle = .main) -> ExpoPushCompatibility? {
        #if targetEnvironment(simulator)
        return nil
        #else
        guard enabled("CubbiPushCompatibilityVerified", bundle: bundle),
              let appID = bundle.bundleIdentifier,
              let projectID = bundle.object(forInfoDictionaryKey: "CubbiPushProjectID") as? String,
              let team = bundle.object(forInfoDictionaryKey: "CubbiPushTeamID") as? String,
              let rawEnvironment = bundle.object(forInfoDictionaryKey: "CubbiPushAPNSEnvironment") as? String,
              let environment = APNSServiceEnvironment(rawValue: rawEnvironment) else { return nil }

        let profile: Data?
        if let profileURL = bundle.url(forResource: "embedded", withExtension: "mobileprovision") {
            guard let size = try? profileURL.resourceValues(forKeys: [.fileSizeKey]).fileSize,
                  size > 0, size <= 4 * 1_024 * 1_024,
                  let content = try? Data(contentsOf: profileURL) else { return nil }
            profile = content
        } else {
            profile = nil
        }

        return ExpoPushCompatibility(
            explicitlyEnabled: true, physicalDevice: true,
            applicationID: appID, projectID: projectID, signingTeamID: team,
            environment: environment, embeddedProfile: profile,
            verifiedProductionStoreArchive: enabled("CubbiPushStoreArchiveVerified", bundle: bundle)
        )
        #endif
    }

    private static func enabled(_ key: String, bundle: Bundle) -> Bool {
        if let value = bundle.object(forInfoDictionaryKey: key) as? Bool { return value }
        guard let value = bundle.object(forInfoDictionaryKey: key) as? String else { return false }
        return value == "YES" || value == "true"
    }
}
