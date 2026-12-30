import Foundation

public struct PlatformUpdate: Codable, Sendable, Identifiable, Equatable {
    public let latestVersion: String
    public let required: Bool
    public let title: String?
    public let message: String?
    public let storeUrl: URL

    public var id: String { latestVersion }

    public init(latestVersion: String, required: Bool = false, title: String? = nil,
                message: String? = nil, storeUrl: URL) {
        self.latestVersion = latestVersion
        self.required = required
        self.title = title
        self.message = message
        self.storeUrl = storeUrl
    }

    enum CodingKeys: String, CodingKey { case latestVersion, required, title, message, storeUrl }

    public init(from decoder: any Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        latestVersion = try values.decode(String.self, forKey: .latestVersion).trimmingCharacters(in: .whitespacesAndNewlines)
        required = try values.decodeIfPresent(Bool.self, forKey: .required) ?? false
        title = try values.decodeIfPresent(String.self, forKey: .title)?.trimmingCharacters(in: .whitespacesAndNewlines)
        message = try values.decodeIfPresent(String.self, forKey: .message)?.trimmingCharacters(in: .whitespacesAndNewlines)
        storeUrl = try values.decode(URL.self, forKey: .storeUrl)
        guard !latestVersion.isEmpty, title?.isEmpty != true, message?.isEmpty != true,
              Self.isTrustedStoreURL(storeUrl) else {
            throw DecodingError.dataCorruptedError(forKey: .storeUrl, in: values, debugDescription: "Invalid update payload")
        }
    }

    public static func isTrustedStoreURL(_ url: URL) -> Bool {
        guard let scheme = url.scheme?.lowercased(), ["https", "itms-apps"].contains(scheme),
              let host = url.host?.lowercased(), ["apps.apple.com", "itunes.apple.com"].contains(host),
              url.user == nil, url.password == nil, url.port == nil else { return false }
        return !url.path.isEmpty && url.path != "/"
    }
}

public struct AppVersionPayload: Codable, Sendable {
    public let ios: PlatformUpdate?

    public init(ios: PlatformUpdate?) { self.ios = ios }
}

public enum AppVersionRule {
    public static func isNewer(_ candidate: String, than current: String) -> Bool {
        guard let lhs = components(candidate), let rhs = components(current) else { return false }
        let count = max(lhs.count, rhs.count)
        for index in 0..<count {
            let left = index < lhs.count ? lhs[index] : "0"
            let right = index < rhs.count ? rhs[index] : "0"
            if left.count != right.count { return left.count > right.count }
            if left != right { return left.lexicographicallyPrecedes(right) == false }
        }
        return false
    }

    public static func visibleUpdate(_ payload: AppVersionPayload, current: String, dismissed: String?) -> PlatformUpdate? {
        guard let update = payload.ios, PlatformUpdate.isTrustedStoreURL(update.storeUrl),
              isNewer(update.latestVersion, than: current),
              update.required || update.latestVersion != dismissed else { return nil }
        return update
    }

    private static func components(_ source: String) -> [String]? {
        let trimmed = source.trimmingCharacters(in: .whitespacesAndNewlines)
        let parts = trimmed.split(separator: ".", omittingEmptySubsequences: false)
        guard !parts.isEmpty, trimmed.utf8.count <= 128, parts.allSatisfy({
            !$0.isEmpty && $0.utf8.allSatisfy { (48...57).contains($0) }
        }) else { return nil }
        return parts.map { part in
            let digits = part.drop(while: { $0 == "0" })
            return digits.isEmpty ? "0" : String(digits)
        }
    }
}

public struct AppVersionService: Sendable {
    private let api: APIClient

    public init(api: APIClient) { self.api = api }

    public func check(current: String, dismissedVersion: String?) async throws -> PlatformUpdate? {
        let generation = await api.sessionGeneration
        let payload: AppVersionPayload
        do {
            payload = try await api.request(.get, path: "/app/version", authentication: .none)
        } catch let error as APIError where error.statusCode == 401 {
            let latest = await api.sessionGeneration
            guard generation != latest else { throw error }
            payload = try await api.request(.get, path: "/app/version", authentication: .none)
        }
        return AppVersionRule.visibleUpdate(payload, current: current, dismissed: dismissedVersion)
    }
}
