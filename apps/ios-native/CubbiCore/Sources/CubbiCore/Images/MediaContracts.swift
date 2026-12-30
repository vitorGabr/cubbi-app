import Foundation

public struct MediaFile: Sendable, Equatable {
    public let url: URL
    public let sizeBytes: Int
    public let mimeType = "image/jpeg"

    public init(url: URL, sizeBytes: Int) {
        self.url = url
        self.sizeBytes = sizeBytes
    }
}

public struct MediaImageUpload: Codable, Equatable, Sendable {
    public let imageId: String
    public let uploadUrl: URL
    public let method: String
    public let headers: [String: String]
    public let expiresAt: String
}

public struct MediaScanUpload: Codable, Equatable, Sendable {
    public let scanId: String
    public let uploadUrl: URL
    public let method: String
    public let headers: [String: String]
    public let expiresAt: String
}

public struct PhotoCatalogSuggestion: Codable, Equatable, Sendable {
    public let title: String
    public let quantity: Int
    public let brand: String?
    public let color: String?

    public init(title: String, quantity: Int, brand: String?, color: String?) {
        self.title = title
        self.quantity = quantity
        self.brand = brand
        self.color = color
    }
}

public struct PhotoCatalogItem: Encodable, Equatable, Sendable {
    public let title: String
    public let quantity: Int
    public let brand: String?
    public let color: String?
    public let icon: String?

    public init(title: String, quantity: Int, brand: String?, color: String?, icon: String?) {
        self.title = title.trimmingCharacters(in: .whitespacesAndNewlines)
        self.quantity = quantity
        self.brand = Self.optional(brand)
        self.color = Self.optional(color)
        self.icon = Self.optional(icon)
    }

    private static func optional(_ value: String?) -> String? {
        guard let trimmed = value?.trimmingCharacters(in: .whitespacesAndNewlines),
              !trimmed.isEmpty else { return nil }
        return trimmed
    }

    private enum CodingKeys: String, CodingKey {
        case title, quantity, brand, color, icon
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(title, forKey: .title)
        try container.encode(quantity, forKey: .quantity)
        try container.encode(brand, forKey: .brand)
        try container.encode(color, forKey: .color)
        try container.encode(icon, forKey: .icon)
    }
}

public enum MediaFailure: Error, Equatable, Sendable {
    case invalidIdentifier
    case invalidFile
    case invalidResponse
    case sessionChanged
    case invalidSignedUpload
    case expiredUpload
    case signedPutRejected(Int)
    case requestRejected(status: Int, code: String?)
    case reservationUncertain
    case confirmationUncertain
    case analysisUncertain
    case saveUncertain
    case remoteChanged
    case invalidReview
    case cancelled

    public var requiresReconciliation: Bool {
        switch self {
        case .reservationUncertain, .confirmationUncertain, .analysisUncertain, .saveUncertain,
             .remoteChanged, .expiredUpload, .sessionChanged: true
        default: false
        }
    }

    public var planLimitReached: Bool {
        if case .requestRejected(_, let code) = self {
            return code == "plan-limit-exceeded"
        }
        return false
    }
}

public enum MediaImageCheckpoint: Equatable, Sendable {
    case unstarted
    case reserved(MediaImageUpload)
    case uploaded(MediaImageUpload)
    case confirmationUncertain(MediaImageUpload)
    case reservationUncertain
    case completed(NodeImage)

    public var imageID: String? {
        switch self {
        case .reserved(let ticket), .uploaded(let ticket), .confirmationUncertain(let ticket): ticket.imageId
        case .completed(let image): image.id
        default: nil
        }
    }
}

public enum MediaScanCheckpoint: Equatable, Sendable {
    case unstarted
    case reserved(MediaScanUpload)
    case uploaded(MediaScanUpload)
    case analysisUncertain(MediaScanUpload)
    case reservationUncertain
    case completed([PhotoCatalogSuggestion])
}

public struct MediaImageAttempt: Equatable, Sendable {
    public let checkpoint: MediaImageCheckpoint
    public let failure: MediaFailure?
}

public struct MediaScanAttempt: Equatable, Sendable {
    public let checkpoint: MediaScanCheckpoint
    public let failure: MediaFailure?
}
