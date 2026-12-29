import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public enum HTTPMethod: String, Equatable, Sendable {
    case get = "GET"
    case post = "POST"
    case patch = "PATCH"
    case put = "PUT"
    case delete = "DELETE"
}

public struct HTTPResponse: Sendable {
    public let data: Data
    public let statusCode: Int
    public let headers: [String: String]

    public init(data: Data, statusCode: Int, headers: [String: String] = [:]) {
        self.data = data
        self.statusCode = statusCode
        self.headers = headers
    }

    public func header(_ name: String) -> String? {
        headers.first { $0.key.caseInsensitiveCompare(name) == .orderedSame }?.value
    }
}

public protocol HTTPTransport: Sendable {
    func send(_ request: URLRequest) async throws -> HTTPResponse
}

public final class URLSessionTransport: HTTPTransport, Sendable {
    private let session: URLSession

    public init(session: URLSession? = nil) {
        if let session {
            self.session = session
        } else {
            let configuration = URLSessionConfiguration.ephemeral
            configuration.httpShouldSetCookies = false
            configuration.httpCookieStorage = nil
            configuration.urlCache = nil
            configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
            self.session = URLSession(configuration: configuration)
        }
    }

    public func send(_ request: URLRequest) async throws -> HTTPResponse {
        let (data, response) = try await session.data(for: request, delegate: RejectRedirects())
        guard let http = response as? HTTPURLResponse else {
            throw APIError(statusCode: 0, code: "invalid-response", message: "Invalid HTTP response")
        }
        let headers = http.allHeaderFields.reduce(into: [String: String]()) { result, field in
            result[String(describing: field.key)] = String(describing: field.value)
        }
        return HTTPResponse(data: data, statusCode: http.statusCode, headers: headers)
    }
}

private final class RejectRedirects: NSObject, URLSessionTaskDelegate, Sendable {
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

public struct APIConfiguration: Sendable {
    public let baseURL: URL
    public let locale: String
    public let timeZone: String

    public init(baseURL: URL, locale: String = "pt-BR", timeZone: String = TimeZone.current.identifier) {
        self.baseURL = baseURL
        self.locale = locale
        self.timeZone = timeZone
    }
}

public enum APIAuthentication: Equatable, Sendable {
    case required
    case optional
    case none
}

public struct APIErrorDetail: Codable, Equatable, Sendable {
    public let field: String?
    public let message: String
}

public struct APIError: LocalizedError, Equatable, Sendable {
    public let statusCode: Int
    public let code: String?
    public let message: String
    public let details: [APIErrorDetail]?

    public init(statusCode: Int, code: String? = nil, message: String, details: [APIErrorDetail]? = nil) {
        self.statusCode = statusCode
        self.code = code
        self.message = message
        self.details = details
    }

    public var errorDescription: String? { message }

    static var sessionChanged: Self {
        .init(statusCode: 401, code: "unauthorized", message: "The session changed")
    }

    static var noSession: Self {
        .init(statusCode: 401, code: "unauthorized", message: "Authentication is required")
    }

    static func from(_ response: HTTPResponse) -> Self {
        let payload = try? JSONDecoder().decode(ErrorPayload.self, from: response.data)
        let message = response.statusCode >= 500 ? "The service is unavailable" : payload?.message ?? "Request failed"
        return .init(
            statusCode: response.statusCode,
            code: payload?.code ?? (response.statusCode == 401 ? "unauthorized" : "request-error"),
            message: message,
            details: response.statusCode >= 500 ? nil : payload?.details
        )
    }

    private struct ErrorPayload: Decodable {
        let code: String?
        let message: String?
        let details: [APIErrorDetail]?
    }
}
