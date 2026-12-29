import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public struct MediaClient: Sendable {
    public static let maximumImageBytes = 10 * 1_024 * 1_024
    public static let maximumCatalogItems = 50
    public static let maximumQuantity = 9_999

    private let api: APIClient
    private let accountID: String
    private let expectedGeneration: UInt64
    private let signedTransport: any SignedMediaTransport
    private let authorization: ScopedNodeAuthorization?

    public init(
        api: APIClient,
        accountID: String,
        expectedGeneration: UInt64,
        signedTransport: any SignedMediaTransport = URLSessionSignedMediaTransport(),
        authorization: ScopedNodeAuthorization? = nil
    ) {
        self.api = api
        self.accountID = accountID
        self.expectedGeneration = expectedGeneration
        self.signedTransport = signedTransport
        self.authorization = authorization
    }

    public func validateSession() async throws {
        try Task.checkCancellation()
        let context = await api.sessionContext()
        guard context.userID == accountID, context.generation == expectedGeneration else {
            throw MediaFailure.sessionChanged
        }
        if let authorization { try await authorization.validate(nodeID: authorization.nodeID, editing: true) }
    }

    private func verifyScope(_ nodeID: String) throws {
        if let authorization, authorization.nodeID != nodeID { throw MediaFailure.sessionChanged }
    }

    public func listImages(nodeID: String) async throws -> [NodeImage] {
        try verifyScope(nodeID)
        try await validateSession()
        let images: [NodeImage] = try await api.request(
            .get, path: try Self.nodePath(nodeID) + "/images",
            expectedGeneration: expectedGeneration
        )
        try await validateSession()
        return try Self.validatedImages(images, nodeID: nodeID)
    }

    public func deleteImage(nodeID: String, imageID: String) async throws {
        try verifyScope(nodeID)
        try await validateSession()
        do {
            try await api.requestVoid(
                .delete,
                path: try Self.nodePath(nodeID) + "/images/" + Self.identifier(imageID),
                expectedGeneration: expectedGeneration
            )
        } catch let error as APIError where error.statusCode == 404 && error.code == "node-image-not-found" {
            try await validateSession()
            return
        }
        try await validateSession()
    }

    public func orderImages(nodeID: String, imageIDs: [String]) async throws -> [NodeImage] {
        try verifyScope(nodeID)
        try await validateSession()
        guard Set(imageIDs).count == imageIDs.count else { throw MediaFailure.invalidResponse }
        for id in imageIDs { _ = try Self.identifier(id) }
        let images: [NodeImage] = try await api.request(
            .put, path: try Self.nodePath(nodeID) + "/images/order",
            body: OrderImages(imageIds: imageIDs), expectedGeneration: expectedGeneration
        )
        try await validateSession()
        let validated = try Self.validatedImages(images, nodeID: nodeID)
        guard validated.map(\.id) == imageIDs else { throw MediaFailure.remoteChanged }
        return validated
    }

    public func advanceImageUpload(
        nodeID: String,
        file: MediaFile,
        checkpoint: MediaImageCheckpoint = .unstarted
    ) async -> MediaImageAttempt {
        var state = checkpoint
        do {
            try verifyScope(nodeID)
            try await validateSession()
            let path = try Self.nodePath(nodeID)
            if case .confirmationUncertain(let ticket) = state {
                let images = try await listImages(nodeID: nodeID)
                guard let saved = images.first(where: { $0.id == ticket.imageId }) else {
                    return .init(checkpoint: state, failure: .confirmationUncertain)
                }
                return .init(checkpoint: .completed(saved), failure: nil)
            }
            if case .completed = state { return .init(checkpoint: state, failure: nil) }
            if case .reservationUncertain = state {
                return .init(checkpoint: state, failure: .reservationUncertain)
            }

            if case .unstarted = state { try Self.verifyFile(file) }
            if case .unstarted = state {
                do {
                    let ticket: MediaImageUpload = try await api.request(
                        .post, path: path + "/images/uploads",
                        body: ImageUploadBody(mimeType: file.mimeType, sizeBytes: file.sizeBytes),
                        expectedGeneration: expectedGeneration
                    )
                    state = .reserved(ticket)
                    try await validateSession()
                } catch {
                    if Self.isAmbiguous(error) {
                        return .init(checkpoint: .reservationUncertain, failure: .reservationUncertain)
                    }
                    throw error
                }
            }
            if case .reserved(let ticket) = state {
                try Self.verifyFile(file)
                _ = try Self.identifier(ticket.imageId)
                try await put(file, uploadURL: ticket.uploadUrl, method: ticket.method,
                              headers: ticket.headers, expiresAt: ticket.expiresAt)
                state = .uploaded(ticket)
            }
            if case .uploaded(let ticket) = state {
                do {
                    try await validateSession()
                    let image: NodeImage = try await api.request(
                        .post, path: path + "/images/" + Self.identifier(ticket.imageId) + "/complete",
                        body: EmptyBody(), expectedGeneration: expectedGeneration
                    )
                    try await validateSession()
                    guard image.id == ticket.imageId, image.nodeId == nodeID else {
                        return .init(checkpoint: .confirmationUncertain(ticket), failure: .confirmationUncertain)
                    }
                    return .init(checkpoint: .completed(image), failure: nil)
                } catch let error as APIError where error.statusCode == 409 && error.code == "node-image-upload-incomplete" {
                    return .init(checkpoint: .reserved(ticket), failure: Self.failure(error))
                } catch {
                    if Self.isAmbiguous(error) {
                        return .init(checkpoint: .confirmationUncertain(ticket), failure: .confirmationUncertain)
                    }
                    throw error
                }
            }
            return .init(checkpoint: state, failure: .invalidResponse)
        } catch {
            return .init(checkpoint: state, failure: Self.failure(error))
        }
    }

    public func advancePhotoScan(
        placeID: String,
        file: MediaFile,
        checkpoint: MediaScanCheckpoint = .unstarted
    ) async -> MediaScanAttempt {
        var state = checkpoint
        do {
            try verifyScope(placeID)
            try await validateSession()
            let path = try Self.nodePath(placeID)
            switch state {
            case .completed: return .init(checkpoint: state, failure: nil)
            case .reservationUncertain: return .init(checkpoint: state, failure: .reservationUncertain)
            case .analysisUncertain: return .init(checkpoint: state, failure: .analysisUncertain)
            default: break
            }

            if case .unstarted = state { try Self.verifyFile(file) }
            if case .unstarted = state {
                do {
                    let ticket: MediaScanUpload = try await api.request(
                        .post, path: path + "/photo-scans",
                        body: ScanUploadBody(mimeType: file.mimeType),
                        expectedGeneration: expectedGeneration
                    )
                    state = .reserved(ticket)
                    try await validateSession()
                } catch {
                    if Self.isAmbiguous(error) {
                        return .init(checkpoint: .reservationUncertain, failure: .reservationUncertain)
                    }
                    throw error
                }
            }
            if case .reserved(let ticket) = state {
                try Self.verifyFile(file)
                _ = try Self.identifier(ticket.scanId)
                try await put(file, uploadURL: ticket.uploadUrl, method: ticket.method,
                              headers: ticket.headers, expiresAt: ticket.expiresAt)
                state = .uploaded(ticket)
            }
            if case .uploaded(let ticket) = state {
                do {
                    try await validateSession()
                    let response: SuggestionsResponse = try await api.request(
                        .post, path: path + "/photo-scans/" + Self.identifier(ticket.scanId) + "/suggestions",
                        expectedGeneration: expectedGeneration, timeout: 60
                    )
                    try await validateSession()
                    return .init(checkpoint: .completed(response.items), failure: nil)
                } catch {
                    if Self.isAmbiguous(error) {
                        return .init(checkpoint: .analysisUncertain(ticket), failure: .analysisUncertain)
                    }
                    throw error
                }
            }
            return .init(checkpoint: state, failure: .invalidResponse)
        } catch {
            return .init(checkpoint: state, failure: Self.failure(error))
        }
    }

    public func savePhotoItems(placeID: String, items: [PhotoCatalogItem]) async throws -> [Node] {
        try verifyScope(placeID)
        try await validateSession()
        guard !items.isEmpty, items.count <= Self.maximumCatalogItems,
              items.allSatisfy({ !$0.title.isEmpty && $0.title.count <= 200 && (1...Self.maximumQuantity).contains($0.quantity) })
        else { throw MediaFailure.invalidReview }
        let path = try Self.nodePath(placeID)
        do {
            let saved: [Node] = try await api.request(
                .post, path: path + "/photo-items", body: SaveItemsBody(items: items),
                expectedGeneration: expectedGeneration
            )
            try await validateSession()
            guard saved.count == items.count, saved.allSatisfy({ $0.parentId == placeID }),
                  Set(saved.map(\.id)).count == saved.count else { throw MediaFailure.saveUncertain }
            return saved
        } catch {
            if Self.isAmbiguous(error) { throw MediaFailure.saveUncertain }
            throw Self.failure(error)
        }
    }

    private func put(
        _ file: MediaFile, uploadURL: URL, method: String, headers: [String: String], expiresAt: String
    ) async throws {
        try await validateSession()
        guard let expiration = Self.date(expiresAt), expiration > Date() else { throw MediaFailure.expiredUpload }
        guard uploadURL.scheme?.lowercased() == "https", uploadURL.host != nil,
              uploadURL.user == nil, uploadURL.password == nil, uploadURL.fragment == nil,
              method == "PUT", headers.count == 1,
              headers.first?.key.caseInsensitiveCompare("Content-Type") == .orderedSame,
              headers.first?.value == file.mimeType
        else { throw MediaFailure.invalidSignedUpload }

        var request = URLRequest(url: uploadURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 60)
        request.httpMethod = "PUT"
        request.httpShouldHandleCookies = false
        headers.forEach { request.setValue($0.value, forHTTPHeaderField: $0.key) }
        let status = try await signedTransport.put(request: request, file: file.url)
        try await validateSession()
        guard (200..<300).contains(status) else { throw MediaFailure.signedPutRejected(status) }
    }

    private static func verifyFile(_ file: MediaFile) throws {
        guard file.url.isFileURL, file.sizeBytes > 0, file.sizeBytes <= maximumImageBytes,
              let values = try? file.url.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey]),
              values.isRegularFile == true, values.fileSize == file.sizeBytes else {
            throw MediaFailure.invalidFile
        }
    }

    private static func validatedImages(_ images: [NodeImage], nodeID: String) throws -> [NodeImage] {
        guard images.allSatisfy({ $0.nodeId == nodeID && !$0.id.isEmpty }),
              Set(images.map(\.id)).count == images.count else { throw MediaFailure.invalidResponse }
        return images.sorted { left, right in
            if left.position == right.position { return left.id < right.id }
            return left.position < right.position
        }
    }

    private static func nodePath(_ id: String) throws -> String {
        "/nodes/" + (try identifier(id))
    }

    private static func identifier(_ value: String) throws -> String {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_")
        guard !value.isEmpty, value.unicodeScalars.allSatisfy(allowed.contains) else {
            throw MediaFailure.invalidIdentifier
        }
        return value
    }

    private static func date(_ raw: String) -> Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = formatter.date(from: raw) { return date }
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: raw)
    }

    public static func failure(_ error: Error) -> MediaFailure {
        if let failure = error as? MediaFailure { return failure }
        if let apiError = error as? APIError {
            if apiError.statusCode == 401 { return .sessionChanged }
            return .requestRejected(status: apiError.statusCode, code: apiError.code)
        }
        if error is CancellationError { return .cancelled }
        return .requestRejected(status: 0, code: nil)
    }

    private static func isAmbiguous(_ error: Error) -> Bool {
        if let failure = error as? MediaFailure {
            return failure == .saveUncertain || failure == .sessionChanged || failure == .invalidResponse || failure == .cancelled
        }
        if let apiError = error as? APIError {
            return apiError.statusCode == 0 || apiError.statusCode >= 500 || apiError.statusCode == 401 || apiError.statusCode == 408
        }
        return true
    }

    private struct EmptyBody: Encodable, Sendable {}
    private struct ImageUploadBody: Encodable, Sendable { let mimeType: String; let sizeBytes: Int }
    private struct ScanUploadBody: Encodable, Sendable { let mimeType: String }
    private struct OrderImages: Encodable, Sendable { let imageIds: [String] }
    private struct SuggestionsResponse: Decodable, Sendable { let items: [PhotoCatalogSuggestion] }
    private struct SaveItemsBody: Encodable, Sendable { let items: [PhotoCatalogItem] }
}
