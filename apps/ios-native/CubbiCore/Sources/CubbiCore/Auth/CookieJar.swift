import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

struct CookieJar: Sendable {
    private(set) var cookies: [SessionCookie] = []

    init(cookies: [SessionCookie] = []) {
        self.cookies = cookies
    }

    func header(for url: URL) -> String? {
        let values = cookies.filter {
            $0.matches(path: url.path.isEmpty ? "/" : url.path, secureConnection: url.scheme == "https")
        }.sorted { $0.path.count > $1.path.count }.map { "\($0.name)=\($0.value)" }
        return values.isEmpty ? nil : values.joined(separator: "; ")
    }

    func oauthState(for url: URL) -> String? {
        cookies.last {
            normalizedName($0.name) == "better-auth.oauth_state"
                && $0.matches(path: url.path, secureConnection: url.scheme == "https")
        }?.value
    }

    func hasSessionToken(for url: URL) -> Bool {
        cookies.contains {
            normalizedName($0.name) == "better-auth.session_token"
                && $0.matches(path: url.path, secureConnection: url.scheme == "https")
        }
    }

    func sessionTokenExpiration(for url: URL) -> Date? {
        cookies.filter {
            normalizedName($0.name) == "better-auth.session_token"
                && $0.matches(path: url.path, secureConnection: url.scheme == "https")
        }.sorted { $0.path.count > $1.path.count }.first?.expiresAt
    }

    mutating func merge(_ header: String?, url: URL) {
        guard let header, let host = url.host?.lowercased() else { return }
        for field in Self.cookieFields(header) {
            let maxAge = field.split(separator: ";").dropFirst().compactMap { part -> TimeInterval? in
                let pair = part.split(separator: "=", maxSplits: 1).map {
                    $0.trimmingCharacters(in: .whitespaces)
                }
                guard pair.count == 2, pair[0].lowercased() == "max-age" else { return nil }
                return TimeInterval(pair[1])
            }.first
            for cookie in HTTPCookie.cookies(withResponseHeaderFields: ["Set-Cookie": field], for: url) {
                let domain = cookie.domain.lowercased()
                let name = normalizedName(cookie.name)
                let acceptedDomain = domain == host
                    || (domain.hasPrefix(".") && (host == String(domain.dropFirst()) || host.hasSuffix(domain)))
                guard acceptedDomain, name.hasPrefix("better-auth.") || name.hasPrefix("better-auth-"),
                      !cookie.name.contains(where: { $0.isWhitespace || $0.isNewline || $0 == ";" }),
                      !cookie.value.contains(where: { $0.isNewline || $0 == ";" }) else { continue }
                cookies.removeAll { $0.name == cookie.name && $0.path == cookie.path }
                let expiration = maxAge.map { Date().addingTimeInterval($0) } ?? cookie.expiresDate
                if (expiration.map { $0 <= Date() } ?? false) || cookie.value.isEmpty { continue }
                cookies.append(.init(name: cookie.name, value: cookie.value, expiresAt: expiration,
                                     path: cookie.path, secure: cookie.isSecure))
            }
        }
    }

    private static func cookieFields(_ header: String) -> [String] {
        guard let expression = try? NSRegularExpression(pattern: #",\s*(?=[!#$%&'*+.^_`|~0-9A-Za-z-]+=)"#) else {
            return [header]
        }
        var result: [String] = []
        var start = header.startIndex
        for match in expression.matches(in: header, range: NSRange(header.startIndex..., in: header)) {
            guard let range = Range(match.range, in: header) else { continue }
            result.append(String(header[start..<range.lowerBound]))
            start = range.upperBound
        }
        result.append(String(header[start...]))
        return result
    }

    private func normalizedName(_ name: String) -> String {
        if name.hasPrefix("__Secure-") { return String(name.dropFirst("__Secure-".count)) }
        if name.hasPrefix("__Host-") { return String(name.dropFirst("__Host-".count)) }
        return name
    }
}
