import Foundation
import ImageIO
import UniformTypeIdentifiers

enum CubbiMediaError: LocalizedError {
    case invalidImage
    case imageTooLarge
    case invalidRemoteResponse
    case cameraUnavailable
    case cameraPermissionDenied
    case cameraNotReady
    case captureInProgress
    case photoUnavailable

    var errorDescription: String? {
        switch self {
        case .invalidImage: NSLocalizedString("media.invalidImage", tableName: "DesignSystem", value: "Não foi possível abrir a imagem.", comment: "")
        case .imageTooLarge: NSLocalizedString("media.imageTooLarge", tableName: "DesignSystem", value: "A imagem ultrapassa o limite de tamanho.", comment: "")
        case .invalidRemoteResponse: NSLocalizedString("media.invalidRemoteResponse", tableName: "DesignSystem", value: "Não foi possível carregar a imagem.", comment: "")
        case .cameraUnavailable: NSLocalizedString("media.cameraUnavailable", tableName: "DesignSystem", value: "A câmera não está disponível.", comment: "")
        case .cameraPermissionDenied: NSLocalizedString("media.cameraPermissionDenied", tableName: "DesignSystem", value: "Permita o acesso à câmera nos Ajustes.", comment: "")
        case .cameraNotReady: NSLocalizedString("media.cameraNotReady", tableName: "DesignSystem", value: "A câmera ainda não está pronta.", comment: "")
        case .captureInProgress: NSLocalizedString("media.captureInProgress", tableName: "DesignSystem", value: "Aguarde a captura atual.", comment: "")
        case .photoUnavailable: NSLocalizedString("media.photoUnavailable", tableName: "DesignSystem", value: "Não foi possível obter a foto.", comment: "")
        }
    }
}

enum CubbiMediaFiles {
    static func temporaryURL(fileExtension: String) throws -> URL {
        let directory = FileManager.default.temporaryDirectory
            .appendingPathComponent("cubbi-media", isDirectory: true)
        try FileManager.default.createDirectory(
            at: directory,
            withIntermediateDirectories: true,
            attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
        )
        let cleanExtension = fileExtension.filter { $0.isASCII && ($0.isLetter || $0.isNumber) }
        return directory
            .appendingPathComponent(UUID().uuidString)
            .appendingPathExtension(cleanExtension.isEmpty ? "img" : cleanExtension)
    }

    static func protect(_ url: URL) throws {
        try FileManager.default.setAttributes(
            [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication],
            ofItemAtPath: url.path
        )
    }

    static func copyToTemporary(_ source: URL) throws -> URL {
        let destination = try temporaryURL(fileExtension: source.pathExtension)
        do {
            try FileManager.default.copyItem(at: source, to: destination)
            try protect(destination)
            return destination
        } catch {
            remove(destination)
            throw error
        }
    }

    static func remove(_ url: URL) {
        try? FileManager.default.removeItem(at: url)
    }
}

enum CubbiImagePurpose: Sendable {
    case nodePhoto
    case catalogScan

    var maxPixelSize: Int {
        switch self {
        case .nodePhoto: 1_600
        case .catalogScan: 1_024
        }
    }
}

struct CubbiPreparedImage: Sendable {
    let fileURL: URL
    let sizeBytes: Int
    let pixelWidth: Int
    let pixelHeight: Int
    let mimeType = "image/jpeg"

    func removeTemporaryFile() {
        CubbiMediaFiles.remove(fileURL)
    }
}

struct CubbiDecodedImage: @unchecked Sendable {
    let cgImage: CGImage
}

enum CubbiImageProcessor {
    static let maximumUploadBytes = 10 * 1_024 * 1_024

    static func prepare(
        sourceURL: URL,
        purpose: CubbiImagePurpose
    ) async throws -> CubbiPreparedImage {
        let worker = Task.detached(priority: .userInitiated) {
            try prepareSynchronously(sourceURL: sourceURL, purpose: purpose)
        }

        let result = try await withTaskCancellationHandler {
            try await worker.value
        } onCancel: {
            worker.cancel()
        }
        if Task.isCancelled {
            result.removeTemporaryFile()
            throw CancellationError()
        }
        return result
    }

    static func decode(sourceURL: URL, maxPixelSize: Int) async throws -> CubbiDecodedImage {
        let worker = Task.detached(priority: .userInitiated) {
            try Task.checkCancellation()
            let source = try imageSource(url: sourceURL)
            let image = try downsample(source, maxPixelSize: maxPixelSize)
            try Task.checkCancellation()
            return CubbiDecodedImage(cgImage: image)
        }

        return try await withTaskCancellationHandler {
            try await worker.value
        } onCancel: {
            worker.cancel()
        }
    }

    private static func prepareSynchronously(
        sourceURL: URL,
        purpose: CubbiImagePurpose
    ) throws -> CubbiPreparedImage {
        try Task.checkCancellation()
        let image = try downsample(imageSource(url: sourceURL), maxPixelSize: purpose.maxPixelSize)
        let destinationURL = try CubbiMediaFiles.temporaryURL(fileExtension: "jpg")

        do {
            try Task.checkCancellation()
            guard let destination = CGImageDestinationCreateWithURL(
                destinationURL as CFURL,
                UTType.jpeg.identifier as CFString,
                1,
                nil
            ) else {
                throw CubbiMediaError.invalidImage
            }

            CGImageDestinationAddImage(
                destination,
                image,
                [kCGImageDestinationLossyCompressionQuality: 0.7] as CFDictionary
            )

            guard CGImageDestinationFinalize(destination) else {
                throw CubbiMediaError.invalidImage
            }

            try CubbiMediaFiles.protect(destinationURL)
            let size = try destinationURL.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
            guard size > 0 else { throw CubbiMediaError.invalidImage }
            guard size <= maximumUploadBytes else { throw CubbiMediaError.imageTooLarge }
            try Task.checkCancellation()

            return CubbiPreparedImage(
                fileURL: destinationURL,
                sizeBytes: size,
                pixelWidth: image.width,
                pixelHeight: image.height
            )
        } catch {
            CubbiMediaFiles.remove(destinationURL)
            throw error
        }
    }

    private static func imageSource(url: URL) throws -> CGImageSource {
        guard let source = CGImageSourceCreateWithURL(
            url as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary
        ) else {
            throw CubbiMediaError.invalidImage
        }
        return source
    }

    private static func downsample(
        _ source: CGImageSource,
        maxPixelSize: Int
    ) throws -> CGImage {
        guard (1...4_096).contains(maxPixelSize) else { throw CubbiMediaError.invalidImage }

        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixelSize,
            kCGImageSourceShouldCacheImmediately: true
        ]

        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else {
            throw CubbiMediaError.invalidImage
        }

        return image
    }
}
