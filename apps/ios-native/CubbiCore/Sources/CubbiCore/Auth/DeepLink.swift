import Foundation

public enum DeepLink: Equatable, Sendable {
    case emailVerification(email: String, code: String)
    case invite(code: String)

    private static let domains: Set<String> = ["cubbi.site", "www.cubbi.site"]

    public static func parse(_ url: URL) -> DeepLink? {
        guard let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.user == nil, parts.password == nil, parts.port == nil else { return nil }
        let scheme = parts.scheme?.lowercased()
        let host = parts.host?.lowercased()
        if scheme == "https", let host, domains.contains(host),
           parts.path == "/entrar" || parts.path == "/entrar/",
           let fragment = parts.percentEncodedFragment {
            let items: [URLQueryItem] = fragment.split(separator: "&").compactMap { piece in
                let pair = piece.split(separator: "=", maxSplits: 1, omittingEmptySubsequences: false)
                guard pair.count == 2, let name = pair[0].removingPercentEncoding,
                      let value = pair[1].removingPercentEncoding else { return nil }
                return URLQueryItem(name: name, value: value)
            }
            guard items.filter({ $0.name == "email" }).count == 1,
                  items.filter({ $0.name == "code" }).count == 1,
                  let email = items.first(where: { $0.name == "email" })?.value, !email.isEmpty,
                  let code = items.first(where: { $0.name == "code" })?.value,
                  AuthService.isOTP(code) else { return nil }
            return .emailVerification(email: email, code: code)
        }
        let path: String
        if let host, domains.contains(host), scheme == "https" || scheme == "http" {
            path = parts.path
        } else if scheme == "ondetaapp", host == "c" {
            path = "/c" + parts.path
        } else if scheme == "ondetaapp", host == nil || host == "" {
            path = parts.path
        } else if scheme == nil && host == nil {
            path = parts.path.hasPrefix("/") ? parts.path : "/" + parts.path
        } else {
            return nil
        }
        guard path.hasPrefix("/c/") else { return nil }
        let segments = path.split(separator: "/")
        guard segments.count == 2, let last = segments.last,
              let code = inviteCode(String(last)) else { return nil }
        return .invite(code: code)
    }

    public static func parse(_ raw: String) -> DeepLink? {
        guard let url = URL(string: raw) else { return nil }
        return parse(url)
    }

    public static func inviteCode(_ raw: String) -> String? {
        let value = raw.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard (4...32).contains(value.utf8.count), value.utf8.allSatisfy({
            (65...90).contains($0) || (48...57).contains($0) || $0 == 45
        }) else { return nil }
        return value
    }
}
