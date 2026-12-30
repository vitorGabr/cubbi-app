import Foundation

public struct PrivateInventoryImageScope: Hashable, Sendable {
    public let accountID: String
    public let generation: UInt64

    public init(accountID: String, generation: UInt64) {
        self.accountID = accountID
        self.generation = generation
    }
}

public struct InventoryImageEpoch: Hashable, Sendable {
    public let revision: UInt64
    public let revocations: UInt64
    public let active: Bool
    public let revocationInProgress: Bool
    public static let initial = Self(revision: 0, revocations: 0, active: true)
    public static let closed = Self(revision: 0, revocations: 0, active: false)

    public init(revision: UInt64, revocations: UInt64, active: Bool, revocationInProgress: Bool = false) {
        self.revision = revision
        self.revocations = revocations
        self.active = active
        self.revocationInProgress = revocationInProgress
    }
}

public enum PrivateInventoryImageReference: Hashable, Sendable {
    case thumbnail(nodeID: String, url: URL, nodeRevision: String)
    case photo(nodeID: String, imageID: String, url: URL, expiresAt: String, createdAt: String)

    public var nodeID: String {
        switch self {
        case .thumbnail(let nodeID, _, _), .photo(let nodeID, _, _, _, _): nodeID
        }
    }

    public var url: URL {
        switch self {
        case .thumbnail(_, let url, _), .photo(_, _, let url, _, _): url
        }
    }
}

public struct PrivateInventoryImageKey: Hashable, Sendable {
    public let scope: PrivateInventoryImageScope
    public let nodeID: String
    public let objectIdentity: String
    public let contentRevision: String
    public let maxPixelSize: Int

    public init(scope: PrivateInventoryImageScope, nodeID: String, objectIdentity: String, contentRevision: String, maxPixelSize: Int) {
        self.scope = scope
        self.nodeID = nodeID
        self.objectIdentity = objectIdentity
        self.contentRevision = contentRevision
        self.maxPixelSize = maxPixelSize
    }
}

public struct PrivateInventoryImageAuthorization: Equatable, Sendable {
    public let url: URL
    public let expiresAt: Date?
    public let cacheKey: PrivateInventoryImageKey?
}

public enum PrivateInventoryImageError: Error, Equatable, Sendable {
    case inaccessible
    case staleReference
    case expired
    case invalidURL
    case invalidSize
}

public enum PrivateInventoryImagePolicy {
    private static let signatureFields: Set<String> = [
        "x-amz-algorithm", "x-amz-credential", "x-amz-date", "x-amz-expires",
        "x-amz-signedheaders", "x-amz-signature", "x-amz-security-token",
        "x-amz-content-sha256"
    ]

    public static func objectIdentity(_ url: URL) -> String? {
        guard var parts = secureComponents(url) else { return nil }
        let items = parts.queryItems ?? []
        let hasSignature = items.contains { $0.name.lowercased() == "x-amz-signature" && !($0.value ?? "").isEmpty }
        if hasSignature {
            parts.queryItems = items.filter { !signatureFields.contains($0.name.lowercased()) }
            if parts.queryItems?.isEmpty == true { parts.query = nil }
        }
        return parts.string
    }

    static func membershipChanges(
        before: [NodeListItem], after: [NodeListItem], authoritativeMembership: Bool
    ) -> (removed: Bool, changed: Bool) {
        let prior = Dictionary(before.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let currentIDs = Set(after.map(\.id))
        let removed = authoritativeMembership && !Set(prior.keys).isSubset(of: currentIDs)
        let changed = after.contains { item in
            guard let previous = prior[item.id] else { return false }
            return previous.parentId != item.parentId ||
                previous.ancestors.map(\.id) != item.ancestors.map(\.id) ||
                previous.updatedAt != item.updatedAt ||
                changedURL(previous.thumbnailUrl, item.thumbnailUrl)
        }
        return (removed, changed)
    }

    static func detailsChanged(before: NodeDetails, after: NodeDetails) -> Bool {
        guard before.node.id == after.node.id,
              before.node.parentId == after.node.parentId,
              before.node.updatedAt == after.node.updatedAt,
              before.path.map(\.id) == after.path.map(\.id) else { return true }
        let prior = Dictionary(before.images.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        if !Set(prior.keys).isSubset(of: Set(after.images.map(\.id))) { return true }
        return after.images.contains { photo in
            guard let previous = prior[photo.id] else { return false }
            let beforeExpiry = InventoryCalendar.instant(previous.urlExpiresAt)
            let afterExpiry = InventoryCalendar.instant(photo.urlExpiresAt)
            let expiryShortened = beforeExpiry.map { old in
                afterExpiry.map { $0 < old } ?? true
            } ?? false
            return previous.nodeId != photo.nodeId ||
                previous.createdAt != photo.createdAt ||
                changedURL(previous.url, photo.url) || expiryShortened
        }
    }

    private static func changedURL(_ before: String?, _ after: String?) -> Bool {
        guard before != after else { return false }
        guard let before, let after,
              let oldURL = URL(string: before), let newURL = URL(string: after),
              let previous = objectIdentity(oldURL), let current = objectIdentity(newURL),
              previous == current else { return true }
        if let oldExpiry = signatureExpiry(oldURL) {
            return signatureExpiry(newURL).map { $0 < oldExpiry } ?? true
        }
        return false
    }

    public static func signatureExpiry(_ url: URL) -> Date? {
        guard let parts = secureComponents(url) else { return nil }
        let items = parts.queryItems ?? []

        func unique(_ name: String) -> String? {
            let values = items.filter { $0.name.lowercased() == name }
            guard values.count == 1 else { return nil }
            return values[0].value
        }

        guard let signature = unique("x-amz-signature"), !signature.isEmpty,
              let issued = unique("x-amz-date"),
              let expires = unique("x-amz-expires"),
              let seconds = Int(expires), (1...604_800).contains(seconds) else { return nil }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "yyyyMMdd'T'HHmmss'Z'"
        formatter.isLenient = false
        guard let date = formatter.date(from: issued), formatter.string(from: date) == issued else { return nil }
        return date.addingTimeInterval(TimeInterval(seconds))
    }

    public static func authorization(
        scope: PrivateInventoryImageScope,
        reference: PrivateInventoryImageReference,
        ownedNode: NodeListItem?,
        details: NodeDetails?,
        allowUnprovenEphemeral: Bool,
        maxPixelSize: Int,
        now: Date = .now
    ) throws -> PrivateInventoryImageAuthorization {
        guard (1...1_600).contains(maxPixelSize) else { throw PrivateInventoryImageError.invalidSize }
        guard let requested = objectIdentity(reference.url) else { throw PrivateInventoryImageError.invalidURL }

        guard let ownedNode else {
            guard allowUnprovenEphemeral else { throw PrivateInventoryImageError.inaccessible }
            let expiry: Date?
            switch reference {
            case .thumbnail: expiry = signatureExpiry(reference.url)
            case .photo(_, _, _, let expiresAt, _):
                guard let explicit = InventoryCalendar.instant(expiresAt) else { throw PrivateInventoryImageError.expired }
                expiry = earliest(explicit, signatureExpiry(reference.url))
            }
            if let expiry, expiry <= now { throw PrivateInventoryImageError.expired }
            return .init(url: reference.url, expiresAt: expiry, cacheKey: nil)
        }

        guard ownedNode.id == reference.nodeID else { throw PrivateInventoryImageError.inaccessible }

        let verifiedURL: URL
        let revision: String
        let identity: String
        let expiry: Date?

        switch reference {
        case .thumbnail(_, _, let nodeRevision):
            guard ownedNode.updatedAt == nodeRevision,
                  let currentURL = ownedNode.thumbnailUrl.flatMap(URL.init(string:)),
                  objectIdentity(currentURL) == requested else {
                throw PrivateInventoryImageError.staleReference
            }
            verifiedURL = currentURL
            revision = nodeRevision
            identity = "cover:" + requested
            expiry = signatureExpiry(currentURL)
        case .photo(let nodeID, let imageID, _, _, let createdAt):
            guard details?.node.id == nodeID,
                  let image = details?.images.first(where: { $0.id == imageID && $0.nodeId == nodeID }),
                  image.createdAt == createdAt,
                  let currentURL = URL(string: image.url),
                  objectIdentity(currentURL) == requested else {
                throw PrivateInventoryImageError.staleReference
            }
            guard let explicit = InventoryCalendar.instant(image.urlExpiresAt) else {
                throw PrivateInventoryImageError.expired
            }
            verifiedURL = currentURL
            revision = createdAt
            identity = "image:" + imageID + ":" + requested
            expiry = earliest(explicit, signatureExpiry(currentURL))
        }

        if let expiry, expiry <= now { throw PrivateInventoryImageError.expired }
        let key = expiry.map { _ in
            PrivateInventoryImageKey(
                scope: scope, nodeID: reference.nodeID,
                objectIdentity: identity, contentRevision: revision, maxPixelSize: maxPixelSize
            )
        }
        return .init(url: verifiedURL, expiresAt: expiry, cacheKey: key)
    }

    private static func secureComponents(_ url: URL) -> URLComponents? {
        guard var parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.scheme?.lowercased() == "https",
              let host = parts.host?.lowercased(), !host.isEmpty,
              parts.user == nil, parts.password == nil, parts.fragment == nil,
              parts.percentEncodedPath.count > 1 else { return nil }
        parts.scheme = "https"
        parts.host = host
        return parts
    }

    private static func earliest(_ first: Date, _ second: Date?) -> Date {
        second.map { min(first, $0) } ?? first
    }
}

public struct PrivateInventoryImageAuthority: Sendable {
    public let scope: PrivateInventoryImageScope
    private let api: APIClient
    private let repository: NodeRepository

    public init(scope: PrivateInventoryImageScope, api: APIClient, repository: NodeRepository) {
        self.scope = scope
        self.api = api
        self.repository = repository
    }

    public func authorize(
        _ reference: PrivateInventoryImageReference,
        epoch: InventoryImageEpoch,
        maxPixelSize: Int,
        now: Date = .now
    ) async throws -> PrivateInventoryImageAuthorization {
        try Task.checkCancellation()
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        guard epoch.active, try await repository.currentImageEpoch() == epoch else {
            throw PrivateInventoryImageError.inaccessible
        }

        let owned = try await repository.ownedNode(reference.nodeID)
        let details: NodeDetails?
        if owned != nil, case .photo = reference {
            details = try await repository.localDetails(for: reference.nodeID)
        } else {
            details = nil
        }

        let authorization = try PrivateInventoryImagePolicy.authorization(
            scope: scope, reference: reference, ownedNode: owned, details: details,
            allowUnprovenEphemeral: epoch.revocations == 0, maxPixelSize: maxPixelSize, now: now
        )

        try Task.checkCancellation()
        try await api.validateSession(accountID: scope.accountID, generation: scope.generation)
        guard try await repository.currentImageEpoch() == epoch else { throw PrivateInventoryImageError.inaccessible }
        return authorization
    }
}
