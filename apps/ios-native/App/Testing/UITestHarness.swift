#if DEBUG
import CubbiCore
import Foundation

enum UITestHarness {
    static let scenario = "inventory-smoke"

    static func isEnabled(config: APIConfiguration) -> Bool {
        let url = config.baseURL
        return ProcessInfo.processInfo.environment["CUBBI_UI_TEST_SCENARIO"] == scenario
            && url.scheme == "https"
            && url.host == "127.0.0.1"
            && url.port == 9
            && (url.path.isEmpty || url.path == "/")
            && url.query == nil
            && url.fragment == nil
            && url.user == nil
            && url.password == nil
    }

    @MainActor
    private static let fixturePreferences: UserDefaults = {
        let suite = "site.cubbi.ui-fixture." + UUID().uuidString
        guard let defaults = UserDefaults(suiteName: suite) else {
            preconditionFailure("Unable to initialize isolated UI fixture preferences")
        }
        let appearance = ProcessInfo.processInfo.environment["CUBBI_UI_TEST_APPEARANCE"]
        let theme: ThemePreference = appearance == "dark" ? .dark : .light
        defaults.set(theme.rawValue, forKey: NativePreferenceKeys.theme)
        defaults.set(LanguagePreference.portuguese.rawValue, forKey: NativePreferenceKeys.language)
        defaults.set("0.0.0", forKey: NativePreferenceKeys.dismissedAppVersion)
        defaults.set(false, forKey: "cubbi.native.welcomeSeen")
        return defaults
    }()

    @MainActor
    static func makePreferences(config: APIConfiguration) -> UserDefaults? {
        guard isEnabled(config: config) else { return nil }
        return fixturePreferences
    }

    static func makeInviteStore(config: APIConfiguration) -> PendingInviteStore? {
        guard isEnabled(config: config) else { return nil }
        return PendingInviteStore(storage: UITestSecureValues())
    }

    static func makeAPI(config: APIConfiguration) -> APIClient? {
        guard isEnabled(config: config) else { return nil }
        return APIClient(
            config: config,
            transport: UITestInventoryTransport(),
            sessionStore: UITestSessionStore()
        )
    }
}

private final class UITestSessionStore: SessionStore, @unchecked Sendable {
    private let lock = NSLock()
    private var state: StoredAuthState?

    func load() throws -> StoredAuthState? { lock.withLock { state } }

    func save(_ state: StoredAuthState) throws {
        lock.withLock { self.state = state }
    }

    func clear() throws {
        lock.withLock { state = nil }
    }
}

private final class UITestSecureValues: SecureValueStore, @unchecked Sendable {
    private let lock = NSLock()
    private var values: [String: String] = [:]

    func read(key: String) throws -> String? {
        lock.withLock { values[key] }
    }

    func write(_ value: String, key: String) throws {
        lock.withLock { values[key] = value }
    }

    func remove(key: String) throws {
        lock.withLock { _ = values.removeValue(forKey: key) }
    }
}

private actor UITestInventoryTransport: HTTPTransport {
    private static let email = "inventory-test@cubbi.invalid"
    private static let otp = "123456"
    private static let owner = "ui-fixture-owner"
    private static let token = "ui-fixture-token"
    private static let signedCookie = token + "." + Data(repeating: 1, count: 32).base64EncodedString()
    private static let rootID = "ui-fixture-room"
    private static let itemID = "ui-fixture-item"
    private static let seedDate = "2026-01-01T00:00:00.000Z"

    private var otpRequested = false
    private var authenticated = false
    private var sequence = 2
    private var nodes: [String: Node]

    init() {
        let environment = Node(
            id: Self.rootID,
            parentId: nil,
            title: "Sala QA",
            description: nil,
            metadata: ["icon": .string("sofa")],
            childrenCount: 1,
            sortKey: "000001",
            createdAt: Self.seedDate,
            updatedAt: Self.seedDate
        )
        let item = Node(
            id: Self.itemID,
            parentId: Self.rootID,
            title: "Controle QA",
            description: "Na caixa de teste",
            metadata: ["icon": .string("controle-remoto")],
            childrenCount: 0,
            sortKey: "000001",
            createdAt: Self.seedDate,
            updatedAt: Self.seedDate
        )
        nodes = [environment.id: environment, item.id: item]
    }

    func send(_ request: URLRequest) async throws -> HTTPResponse {
        try Task.checkCancellation()

        guard let url = request.url,
              url.scheme == "https",
              url.host == "127.0.0.1",
              url.port == 9,
              url.user == nil,
              url.password == nil,
              url.fragment == nil else {
            throw URLError(.unsupportedURL)
        }

        let method = request.httpMethod ?? ""
        let path = url.path

        if method == "GET", path == "/app/version" {
            return literal(#"{"ios":null}"#)
        }

        if method == "POST", path == "/api/auth/email-otp/send-verification-otp" {
            guard let input = try? decode(RequestOTP.self, request: request),
                  input.email == Self.email, input.type == "sign-in",
                  request.value(forHTTPHeaderField: "expo-origin") == "ondetaapp://",
                  request.value(forHTTPHeaderField: "x-skip-oauth-proxy") == "true" else {
                return rejection(400, code: "INVALID_EMAIL")
            }
            otpRequested = true
            return literal("{}")
        }

        if method == "POST", path == "/api/auth/sign-in/email-otp" {
            guard otpRequested,
                  let input = try? decode(VerifyOTP.self, request: request),
                  input.email == Self.email, input.otp == Self.otp,
                  request.value(forHTTPHeaderField: "expo-origin") == "ondetaapp://" else {
                return rejection(400, code: "INVALID_OTP")
            }

            authenticated = true
            otpRequested = false
            return literal("{}", headers: [
                "Set-Cookie": "better-auth.session_token=\(Self.signedCookie); Path=/; Secure; HttpOnly; Max-Age=3600"
            ])
        }

        guard authorized(request) else {
            return rejection(401, code: "unauthorized")
        }

        if method == "GET" {
            switch path {
            case "/api/auth/get-session":
                return try json(session())
            case "/nodes/roots":
                return try json(list(parent: nil))
            case "/nodes/recent":
                let limit = min(100, max(1, integer("limit", url: url, fallback: 100)))
                let recent = nodes.values
                    .filter { $0.parentId != nil }
                    .sorted { left, right in
                        left.createdAt == right.createdAt ? left.id < right.id : left.createdAt > right.createdAt
                    }
                    .prefix(limit)
                return try json(recent.map(listItem))
            case "/nodes/search":
                return try search(url: url)
            case "/me/reminder-preferences":
                return try json(ReminderPreferences(reminderTime: "09:00", timezone: "America/Sao_Paulo"))
            case "/me/subscription":
                return try json(subscription())
            case "/insights":
                return try json(InventoryInsights(
                    today: InventoryCalendar.isoDate(.now),
                    value: .init(totalCents: 0, pricedItems: 0, environments: []),
                    deadlines: [], outOfStock: [], damaged: []
                ))
            case "/reminders", "/invites", "/loans/contacts":
                return literal("[]")
            case "/shares":
                return literal(#"{"owned":[],"joined":[]}"#)
            case "/loans":
                return literal(#"{"lent":[],"borrowed":[]}"#)
            default:
                return try nodeRequest(path: path)
            }
        }

        if method == "POST" && path == "/nodes" {
            return try create(request: request)
        }

        if method == "POST" && path == "/api/auth/sign-out" {
            authenticated = false
            return literal("{}", headers: [
                "Set-Cookie": "better-auth.session_token=; Path=/; Secure; Max-Age=0"
            ])
        }

        return rejection(404, code: "fixture-route-not-found")
    }

    private func authorized(_ request: URLRequest) -> Bool {
        guard authenticated, let header = request.value(forHTTPHeaderField: "Cookie") else { return false }
        return header.split(separator: ";").contains {
            $0.trimmingCharacters(in: .whitespaces) == "better-auth.session_token=\(Self.signedCookie)"
        }
    }

    private func session() -> AuthSession {
        AuthSession(
            user: AuthUser(
                id: Self.owner,
                name: "Conta de Teste",
                email: Self.email,
                emailVerified: true,
                createdAt: Self.seedDate,
                updatedAt: Self.seedDate
            ),
            session: AuthSessionDetails(
                id: "ui-fixture-session",
                userId: Self.owner,
                expiresAt: InventoryCalendar.isoInstant(Date().addingTimeInterval(3600)),
                token: Self.token,
                createdAt: Self.seedDate,
                updatedAt: Self.seedDate
            )
        )
    }

    private func subscription() -> CubbiSubscription {
        .init(
            plan: .free, entitlementId: "pro", status: .inactive,
            productId: nil, store: nil, expiresAt: nil, willRenew: false,
            syncedAt: nil, limits: .init(nodes: 100, imagesPerNode: 1),
            usage: .init(nodes: nodes.count)
        )
    }

    private struct RequestOTP: Decodable {
        let email: String
        let type: String
    }

    private struct VerifyOTP: Decodable {
        let email: String
        let otp: String
    }

    private struct CreateBody: Decodable {
        let parentId: String?
        let title: String
        let description: String?
        let metadata: [String: JSONValue]?
    }

    private func create(request: URLRequest) throws -> HTTPResponse {
        guard let input = try? decode(CreateBody.self, request: request),
              let bytes = request.httpBody,
              let fields = try? JSONSerialization.jsonObject(with: bytes) as? [String: Any],
              fields.keys.contains("parentId"),
              let icon = input.metadata?["icon"]?.stringValue, !icon.isEmpty,
              !input.title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              input.title.count <= 200,
              input.parentId == nil || nodes[input.parentId ?? ""] != nil else {
            return rejection(400, code: "validation-error")
        }

        sequence += 1
        let timestamp = InventoryCalendar.isoInstant(.now)
        let node = Node(
            id: "ui-fixture-created-\(sequence)",
            parentId: input.parentId,
            title: input.title,
            description: input.description,
            metadata: input.metadata ?? [:],
            childrenCount: 0,
            sortKey: String(format: "%06d", sequence),
            createdAt: timestamp,
            updatedAt: timestamp
        )
        nodes[node.id] = node

        if let parentID = node.parentId, let parent = nodes[parentID] {
            nodes[parentID] = Node(
                id: parent.id,
                parentId: parent.parentId,
                title: parent.title,
                description: parent.description,
                metadata: parent.metadata,
                childrenCount: nodes.values.filter { $0.parentId == parentID }.count,
                sortKey: parent.sortKey,
                createdAt: parent.createdAt,
                updatedAt: timestamp
            )
        }

        return try json(node, status: 201)
    }

    private func nodeRequest(path: String) throws -> HTTPResponse {
        let parts = path.split(separator: "/").map(String.init)
        guard parts.count >= 3, parts[0] == "nodes",
              let node = nodes[parts[1]] else {
            return rejection(404, code: "node-not-found")
        }

        switch parts[2] {
        case "children" where parts.count == 3:
            return try json(list(parent: node.id))
        case "details" where parts.count == 3:
            return try json(NodeDetails(
                node: node, path: pathTo(node), images: [], properties: [], reminders: [], history: []
            ))
        case "images" where parts.count == 3,
             "properties" where parts.count == 3,
             "reminders" where parts.count == 3:
            return literal("[]")
        case "loans" where parts.count == 4 && parts[3] == "active":
            return literal("null")
        default:
            return rejection(404, code: "fixture-route-not-found")
        }
    }

    private func search(url: URL) throws -> HTTPResponse {
        let query = normalize(parameter("q", url: url) ?? "")
        let root = parameter("rootId", url: url)
        let limit = min(100, max(1, integer("limit", url: url, fallback: 40)))
        let offset = max(0, integer("offset", url: url, fallback: 0))
        let candidates = nodes.values
            .filter { node in
                guard !query.isEmpty else { return false }
                if let root {
                    guard node.id != root, pathTo(node).contains(where: { $0.id == root }) else { return false }
                }
                return normalize(node.title).contains(query) || normalize(node.description ?? "").contains(query)
            }
            .sorted { $0.id < $1.id }
        return try json(NodeSearchResult(
            data: candidates.dropFirst(offset).prefix(limit).map(listItem),
            meta: .init(total: candidates.count, limit: limit, offset: offset)
        ))
    }

    private func list(parent: String?) -> [NodeListItem] {
        nodes.values
            .filter { $0.parentId == parent }
            .sorted { $0.sortKey < $1.sortKey }
            .map(listItem)
    }

    private func listItem(_ node: Node) -> NodeListItem {
        NodeListItem(node: node, thumbnailUrl: nil, ancestors: Array(pathTo(node).dropLast()))
    }

    private func pathTo(_ node: Node) -> [NodePathItem] {
        var result: [NodePathItem] = []
        var current: Node? = node
        var seen = Set<String>()
        while let value = current, seen.insert(value.id).inserted {
            result.append(.init(id: value.id, title: value.title))
            current = value.parentId.flatMap { nodes[$0] }
        }
        return Array(result.reversed())
    }

    private func normalize(_ text: String) -> String {
        text.folding(options: .diacriticInsensitive, locale: Locale(identifier: "en_US_POSIX"))
            .lowercased()
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func parameter(_ name: String, url: URL) -> String? {
        URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first { $0.name == name }?.value
    }

    private func integer(_ name: String, url: URL, fallback: Int) -> Int {
        parameter(name, url: url).flatMap(Int.init) ?? fallback
    }

    private func decode<T: Decodable>(_ type: T.Type, request: URLRequest) throws -> T {
        guard let data = request.httpBody else { throw URLError(.cannotDecodeContentData) }
        return try JSONDecoder().decode(type, from: data)
    }

    private func json<T: Encodable>(_ value: T, status: Int = 200) throws -> HTTPResponse {
        HTTPResponse(data: try JSONEncoder().encode(value), statusCode: status)
    }

    private func literal(
        _ value: String, status: Int = 200, headers: [String: String] = [:]
    ) -> HTTPResponse {
        HTTPResponse(data: Data(value.utf8), statusCode: status, headers: headers)
    }

    private func rejection(_ status: Int, code: String) -> HTTPResponse {
        literal("{\"code\":\"\(code)\",\"message\":\"Synthetic fixture rejected the request\"}", status: status)
    }
}
#endif
