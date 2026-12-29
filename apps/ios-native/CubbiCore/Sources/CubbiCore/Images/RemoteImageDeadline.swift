import Foundation

public enum RemoteImageDeadline: Equatable, Sendable {
    case unrestricted
    case expires(Date)

    public static func resolve(url: URL, explicitExpiry: String?) throws -> Self {
        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              components.scheme?.lowercased() == "https", components.host?.isEmpty == false,
              components.user == nil, components.password == nil, components.fragment == nil else {
            throw PrivateInventoryImageError.invalidURL
        }

        let signedFields = Set(["x-amz-signature", "x-amz-date", "x-amz-expires", "x-amz-credential", "x-amz-algorithm"])
        let isSigned = (components.queryItems ?? []).contains { signedFields.contains($0.name.lowercased()) }
        let signature = PrivateInventoryImagePolicy.signatureExpiry(url)
        if isSigned && signature == nil { throw PrivateInventoryImageError.expired }

        if let explicitExpiry {
            guard let explicit = InventoryCalendar.instant(explicitExpiry) else {
                throw PrivateInventoryImageError.expired
            }
            return .expires(signature.map { min($0, explicit) } ?? explicit)
        }
        return signature.map(Self.expires) ?? .unrestricted
    }

    public var date: Date? {
        if case .expires(let expiry) = self { return expiry }
        return nil
    }

    public func permitsDisplay(at now: Date = .now) -> Bool {
        date.map { $0 > now } ?? true
    }
}
