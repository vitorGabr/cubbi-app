import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public protocol SignedMediaTransport: Sendable {
    func put(request: URLRequest, file: URL) async throws -> Int
}

public final class URLSessionSignedMediaTransport: SignedMediaTransport, Sendable {
    private let session: URLSession

    public init() {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.httpShouldSetCookies = false
        configuration.httpCookieStorage = nil
        configuration.urlCredentialStorage = nil
        configuration.urlCache = nil
        configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
        configuration.httpMaximumConnectionsPerHost = 3
        session = URLSession(configuration: configuration)
    }

    public func put(request: URLRequest, file: URL) async throws -> Int {
        let (_, response) = try await session.upload(
            for: request,
            fromFile: file,
            delegate: RejectSignedMediaRedirects()
        )
        guard let httpResponse = response as? HTTPURLResponse else {
            throw MediaFailure.invalidResponse
        }
        return httpResponse.statusCode
    }
}

private final class RejectSignedMediaRedirects: NSObject, URLSessionTaskDelegate, Sendable {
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
