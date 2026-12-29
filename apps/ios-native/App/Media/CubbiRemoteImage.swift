import Foundation
import SwiftUI

enum CubbiSignedImageLoader {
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

    enum Failure: Error, Sendable {
        case accessRejected
    }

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

        guard let http = response as? HTTPURLResponse else { throw CubbiMediaError.invalidRemoteResponse }
        if [401, 403, 404].contains(http.statusCode) { throw Failure.accessRejected }
        guard (200..<300).contains(http.statusCode), http.url?.scheme?.lowercased() == "https" else {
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

    @State private var display: Display?

    init(url: URL?, contentMode: ContentMode = .fill, maxPixelSize: Int = 512) {
        self.url = url
        self.contentMode = contentMode
        self.maxPixelSize = maxPixelSize
    }

    private struct Request: Equatable, Sendable {
        let url: URL?
        let maxPixelSize: Int
    }

    private struct Display {
        let request: Request
        let image: CubbiDecodedImage
    }

    private var requested: Request { Request(url: url, maxPixelSize: maxPixelSize) }

    var body: some View {
        let request = requested
        CubbiDecodedImageSurface(
            image: display?.request == request ? display?.image : nil,
            contentMode: contentMode
        )
        .task(id: request) {
            display = nil
            guard let url, !Task.isCancelled else { return }
            do {
                let decoded = try await CubbiSignedImageLoader.load(url: url, maxPixelSize: maxPixelSize)
                try Task.checkCancellation()
                guard request == requested else { return }
                display = Display(request: request, image: decoded)
            } catch {
                return
            }
        }
    }
}

struct CubbiDecodedImageSurface: View {
    let image: CubbiDecodedImage?
    let contentMode: ContentMode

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
    }
}
