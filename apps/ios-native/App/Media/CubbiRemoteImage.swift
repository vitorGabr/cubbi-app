import Foundation
import SwiftUI

private enum CubbiSignedImageLoader {
    static let session: URLSession = {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.httpShouldSetCookies = false
        configuration.httpCookieStorage = nil
        configuration.urlCredentialStorage = nil
        configuration.urlCache = nil
        configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
        configuration.httpMaximumConnectionsPerHost = 4
        configuration.timeoutIntervalForRequest = 30
        return URLSession(configuration: configuration)
    }()

    static func load(
        url: URL,
        maxPixelSize: Int
    ) async throws -> CubbiDecodedImage {
        guard url.scheme?.lowercased() == "https", url.host != nil,
              url.user == nil, url.password == nil, url.fragment == nil else {
            throw CubbiMediaError.invalidRemoteResponse
        }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        request.httpShouldHandleCookies = false
        let (file, response) = try await session.download(for: request, delegate: RejectSignedImageRedirects())
        defer { CubbiMediaFiles.remove(file) }

        guard let http = response as? HTTPURLResponse,
              (200..<300).contains(http.statusCode),
              http.url?.scheme?.lowercased() == "https" else {
            throw CubbiMediaError.invalidRemoteResponse
        }

        let size = try file.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        guard size > 0, size <= CubbiImageProcessor.maximumUploadBytes else {
            throw CubbiMediaError.imageTooLarge
        }

        return try await CubbiImageProcessor.decode(sourceURL: file, maxPixelSize: maxPixelSize)
    }
}

private final class RejectSignedImageRedirects: NSObject, URLSessionTaskDelegate, Sendable {
    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping @Sendable (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}

struct CubbiRemoteImage: View {
    let url: URL?
    var contentMode: ContentMode = .fill
    var maxPixelSize = 512
    var privateCache: CubbiPrivateImageCache?
    var verifiedOwnImageKey: CubbiPrivateImageKey?

    @State private var image: CubbiDecodedImage?

    init(
        url: URL?,
        contentMode: ContentMode = .fill,
        maxPixelSize: Int = 512,
        privateCache: CubbiPrivateImageCache? = nil,
        verifiedOwnImageKey: CubbiPrivateImageKey? = nil
    ) {
        self.url = url
        self.contentMode = contentMode
        self.maxPixelSize = maxPixelSize
        self.privateCache = privateCache
        self.verifiedOwnImageKey = verifiedOwnImageKey
    }

    private struct Request: Equatable {
        let url: URL?
        let maxPixelSize: Int
        let verifiedOwnImageKey: CubbiPrivateImageKey?
        let cacheIdentity: UUID?
    }

    var body: some View {
        GeometryReader { geometry in
            ZStack {
                CubbiColors.inset

                if let image {
                    Image(decorative: image.cgImage, scale: 1)
                        .resizable()
                        .aspectRatio(contentMode: contentMode)
                        .frame(width: geometry.size.width, height: geometry.size.height)
                        .clipped()
                } else {
                    Image(systemName: "photo")
                        .foregroundStyle(CubbiColors.mutedForeground)
                }
            }
        }
        .accessibilityHidden(true)
        .task(id: Request(
            url: url,
            maxPixelSize: maxPixelSize,
            verifiedOwnImageKey: verifiedOwnImageKey,
            cacheIdentity: privateCache?.identity
        )) {
            image = nil

            var lease: CubbiPrivateImageLease?
            if let privateCache, let verifiedOwnImageKey {
                guard let activeLease = await privateCache.lease(for: verifiedOwnImageKey) else { return }
                lease = activeLease

                if let cached = await privateCache.image(for: activeLease),
                   !Task.isCancelled,
                   await privateCache.isCurrent(activeLease) {
                    image = cached
                    return
                }
            }

            guard let url, !Task.isCancelled else { return }
            do {
                let decoded = try await CubbiSignedImageLoader.load(url: url, maxPixelSize: maxPixelSize)
                try Task.checkCancellation()
                if let privateCache, let lease {
                    guard await privateCache.isCurrent(lease) else { return }
                    try? await privateCache.store(decoded, for: lease)
                    guard await privateCache.isCurrent(lease) else { return }
                }
                try Task.checkCancellation()
                image = decoded
            } catch {
                return
            }
        }
    }
}
