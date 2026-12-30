#if DEBUG
import CubbiCore
import Foundation

enum UITestHarness {
    private static let scenarios: Set<String> = ["inventory-smoke", "inventory-account-switch", "inventory-revoke-node", "inventory-crud", "inventory-typed-properties", "sharing-viewer", "loan-return"]

    static func isEnabled(config: APIConfiguration) -> Bool {
        let url = config.baseURL
        return scenarios.contains(ProcessInfo.processInfo.environment["CUBBI_UI_TEST_SCENARIO"] ?? "")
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
    private static let primaryEmail = "inventory-test@cubbi.invalid"
    private static let secondaryEmail = "inventory-second@cubbi.invalid"
    private static let otp = "123456"
    private var email = "inventory-test@cubbi.invalid"
    private var secondary: Bool { email == Self.secondaryEmail }
    private var owner: String { secondary ? "ui-fixture-owner-second" : "ui-fixture-owner" }
    private var token: String { secondary ? "ui-fixture-token-second" : "ui-fixture-token" }
    private var signedCookie: String { token + "." + Data(repeating: secondary ? 2 : 1, count: 32).base64EncodedString() }
    private let scenario = ProcessInfo.processInfo.environment["CUBBI_UI_TEST_SCENARIO"]
    private var detailReads = 0
    private var revoked = false
    private var fixtureQuantity: NodeProperty?
    private var fixtureLoanReturned = false
    private static let rootID = "ui-fixture-room"
    private static let itemID = "ui-fixture-item"
    private static let seedDate = "2026-01-01T00:00:00.000Z"

    private var requestedEmail: String?
    private var authenticated = false
    private var sequence = 2
    private var nodes: [String: Node]

    init() { nodes = Self.inventory(secondary: false) }

    private static func inventory(secondary: Bool) -> [String: Node] {
        let rootID = secondary ? "ui-fixture-room-second" : Self.rootID
        let itemID = secondary ? "ui-fixture-item-second" : Self.itemID
        let environment = Node(
            id: rootID,
            parentId: nil,
            title: secondary ? "Cozinha Segunda QA" : "Sala QA",
            description: nil,
            metadata: ["icon": .string("sofa")],
            childrenCount: 1,
            sortKey: "000001",
            createdAt: Self.seedDate,
            updatedAt: Self.seedDate
        )
        let item = Node(
            id: itemID,
            parentId: rootID,
            title: secondary ? "Caneca Segunda QA" : "Controle QA",
            description: secondary ? "Na cozinha da segunda conta" : "Na caixa de teste",
            metadata: ["icon": .string("controle-remoto")],
            childrenCount: 0,
            sortKey: "000001",
            createdAt: Self.seedDate,
            updatedAt: Self.seedDate
        )
        return [environment.id: environment, item.id: item]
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
                  (input.email == Self.primaryEmail || (scenario == "inventory-account-switch" && input.email == Self.secondaryEmail)),
                  input.type == "sign-in",
                  request.value(forHTTPHeaderField: "expo-origin") == "ondetaapp://",
                  request.value(forHTTPHeaderField: "x-skip-oauth-proxy") == "true" else {
                return rejection(400, code: "INVALID_EMAIL")
            }
            requestedEmail = input.email
            return literal("{}")
        }

        if method == "POST", path == "/api/auth/sign-in/email-otp" {
            guard let requestedEmail,
                  let input = try? decode(VerifyOTP.self, request: request),
                  input.email == requestedEmail, input.otp == Self.otp,
                  request.value(forHTTPHeaderField: "expo-origin") == "ondetaapp://" else {
                return rejection(400, code: "INVALID_OTP")
            }

            if email != requestedEmail {
                email = requestedEmail
                nodes = Self.inventory(secondary: secondary)
                sequence = 2
            }
            authenticated = true
            self.requestedEmail = nil
            return literal("{}", headers: [
                "Set-Cookie": "better-auth.session_token=\(signedCookie); Path=/; Secure; HttpOnly; Max-Age=3600"
            ])
        }

        guard authorized(request) else {
            return rejection(401, code: "unauthorized")
        }

        if let response = try sharingAndLoanFixtureResponse(method: method, path: path) { return response }

        if scenario == "inventory-typed-properties",
           let response = try quantityPropertyRequest(method: method, path: path, request: request) {
            return response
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

        if scenario == "inventory-crud", path.hasPrefix("/nodes/"),
           method == "PATCH" || method == "DELETE" {
            return try crudMutation(method: method, path: path, request: request)
        }

        if method == "POST" && path == "/api/auth/sign-out" {
            authenticated = false
            requestedEmail = nil
            return literal("{}", headers: [
                "Set-Cookie": "better-auth.session_token=; Path=/; Secure; Max-Age=0"
            ])
        }

        return rejection(404, code: "fixture-route-not-found")
    }

    private func sharingAndLoanFixtureResponse(method: String, path: String) throws -> HTTPResponse? {
        if scenario == "sharing-viewer" && method == "GET" {
            let share = """
                {"id":"ui-share-home","kind":"home","nodeId":"ui-share-root","title":"Casa compartilhada QA","metadata":{},"role":"viewer","owner":{"userId":"ui-share-owner","name":"Proprietária QA","email":"owner@cubbi.invalid"},"members":[{"id":"ui-share-member","userId":"ui-fixture-owner","name":"Conta de Teste","email":"inventory-test@cubbi.invalid","role":"viewer","nodeIds":["ui-share-room"],"joinedAt":"2026-01-01T00:00:00.000Z"}],"roomsCount":2,"itemsCount":2,"createdAt":"2026-01-01T00:00:00.000Z"}
                """
            switch path {
            case "/shares":
                return literal("{\"owned\":[],\"joined\":[\(share)]}")
            case "/shares/ui-share-home":
                return literal(share)
            case "/shares/ui-share-home/rooms":
                return literal(#"[{"nodeId":"ui-share-room","title":"Quarto permitido QA","metadata":{},"itemsCount":1,"shared":true,"memberIds":["ui-share-member"],"updatedAt":"2026-01-01T00:00:00.000Z"},{"nodeId":"ui-share-ungranted","title":"Quarto sem acesso QA","metadata":{},"itemsCount":1,"shared":true,"memberIds":["ui-other-member"],"updatedAt":"2026-01-01T00:00:00.000Z"}]"#)
            case "/shares/ui-share-home/requests", "/shares/ui-share-home/activity":
                return literal("[]")
            case "/nodes/ui-share-room/details":
                let room = sharedFixtureRoom()
                return try json(NodeDetails(node: room, path: sharedFixtureRoomPath(), images: [], properties: [], reminders: [], history: []))
            case "/nodes/ui-share-room/children":
                let child = sharedFixtureItem()
                return try json([NodeListItem(node: child, thumbnailUrl: nil, ancestors: sharedFixtureRoomPath())])
            case "/nodes/ui-share-item/details":
                let item = sharedFixtureItem()
                return try json(NodeDetails(node: item, path: sharedFixtureRoomPath() + [.init(id: item.id, title: item.title)], images: [], properties: [], reminders: [], history: []))
            case "/nodes/ui-share-item/children":
                return literal("[]")
            case "/nodes/ui-share-ungranted/details", "/nodes/ui-share-ungranted/children":
                return rejection(403, code: "access-denied")
            default:
                return nil
            }
        }

        if scenario == "loan-return" {
            if method == "GET" && path == "/loans" {
                return literal("{\"lent\":[\(fixtureLoanJSON())],\"borrowed\":[]}")
            }
            if method == "POST" && path == "/loans/ui-fixture-loan/return" {
                guard !fixtureLoanReturned else { return rejection(409, code: "loan-already-returned") }
                fixtureLoanReturned = true
                return literal(fixtureLoanJSON())
            }
            if method == "GET" && path == "/nodes/ui-fixture-item/loans/active" {
                return literal(fixtureLoanReturned ? "null" : fixtureLoanJSON())
            }
        }
        return nil
    }

    private func sharedFixtureRoom() -> Node {
        Node(id: "ui-share-room", parentId: "ui-share-root", title: "Quarto permitido QA",
             description: nil, metadata: ["icon": .string("cama")], childrenCount: 1,
             sortKey: "000001", createdAt: Self.seedDate, updatedAt: Self.seedDate)
    }

    private func sharedFixtureItem() -> Node {
        Node(id: "ui-share-item", parentId: "ui-share-room", title: "Caneca compartilhada QA",
             description: "Descrição compartilhada QA", metadata: ["icon": .string("caixa-aberta")],
             childrenCount: 0, sortKey: "000001", createdAt: Self.seedDate, updatedAt: Self.seedDate)
    }

    private func sharedFixtureRoomPath() -> [NodePathItem] {
        [.init(id: "ui-outside-root", title: "Raiz externa QA"),
         .init(id: "ui-share-root", title: "Casa compartilhada QA"),
         .init(id: "ui-share-room", title: "Quarto permitido QA")]
    }

    private func fixtureLoanJSON() -> String {
        let status = fixtureLoanReturned ? "returned" : "out"
        let returnedAt = fixtureLoanReturned ? "\"2026-01-02T00:00:00.000Z\"" : "null"
        return #"""
            {"id":"ui-fixture-loan","node":{"id":"ui-fixture-item","title":"Controle QA","metadata":{"icon":"controle-remoto"},"path":[{"id":"ui-fixture-room","title":"Sala QA"},{"id":"ui-fixture-item","title":"Controle QA"}]},"borrower":{"userId":null,"name":"Vizinha QA"},"lentBy":{"userId":"ui-fixture-owner","name":"Conta de Teste"},"dueOn":null,"returnedAt":\#(returnedAt),"status":"\#(status)","createdAt":"2026-01-01T00:00:00.000Z"}
            """#
    }

    private func authorized(_ request: URLRequest) -> Bool {
        guard authenticated, let header = request.value(forHTTPHeaderField: "Cookie") else { return false }
        return header.split(separator: ";").contains {
            $0.trimmingCharacters(in: .whitespaces) == "better-auth.session_token=\(signedCookie)"
        }
    }

    private func session() -> AuthSession {
        AuthSession(
            user: AuthUser(
                id: owner,
                name: secondary ? "Segunda Conta QA" : "Conta de Teste",
                email: email,
                emailVerified: true,
                createdAt: Self.seedDate,
                updatedAt: Self.seedDate
            ),
            session: AuthSessionDetails(
                id: secondary ? "ui-fixture-session-second" : "ui-fixture-session",
                userId: owner,
                expiresAt: InventoryCalendar.isoInstant(Date().addingTimeInterval(3600)),
                token: token,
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

    private struct CRUDUpdateBody: Decodable {
        let title: String?
        let description: String?
        let metadata: [String: JSONValue]?
    }

    private struct CRUDMoveBody: Decodable {
        let parentId: String?
    }

    private func crudMutation(method: String, path: String, request: URLRequest) throws -> HTTPResponse {
        let parts = path.split(separator: "/").map(String.init)
        guard parts.count >= 2, parts[0] == "nodes", let old = nodes[parts[1]] else {
            return rejection(404, code: "node-not-found")
        }
        let timestamp = InventoryCalendar.isoInstant(.now)

        if method == "DELETE", parts.count == 2 {
            guard request.httpBody?.isEmpty != false else { return rejection(400, code: "validation-error") }
            let removed = nodes.values.filter { pathTo($0).contains(where: { $0.id == old.id }) }.map(\.id)
            for id in removed { nodes.removeValue(forKey: id) }
            updateCRUDParentCount(old.parentId, timestamp: timestamp)
            return literal("", status: 204)
        }

        guard method == "PATCH", let bytes = request.httpBody,
              let fields = try? JSONSerialization.jsonObject(with: bytes) as? [String: Any] else {
            return rejection(400, code: "validation-error")
        }

        if parts.count == 2 {
            guard Set(fields.keys).isSubset(of: ["title", "description", "metadata"]),
                  let value = try? decode(CRUDUpdateBody.self, request: request),
                  let title = value.title, !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  title.utf16.count <= 200, (value.description?.utf16.count ?? 0) <= 2000,
                  value.metadata?["icon"]?.stringValue?.isEmpty == false else {
                return rejection(400, code: "validation-error")
            }
            let description = fields.keys.contains("description") ? value.description : old.description
            let updated = Node(id: old.id, parentId: old.parentId, title: title,
                               description: description, metadata: value.metadata ?? old.metadata,
                               childrenCount: old.childrenCount, sortKey: old.sortKey,
                               createdAt: old.createdAt, updatedAt: timestamp)
            nodes[old.id] = updated
            return try json(updated)
        }

        if parts.count == 3, parts[2] == "move" {
            guard Set(fields.keys) == ["parentId"], let value = try? decode(CRUDMoveBody.self, request: request),
                  let parentID = value.parentId, let destination = nodes[parentID],
                  old.parentId != nil, !pathTo(destination).contains(where: { $0.id == old.id }) else {
                return rejection(400, code: "validation-error")
            }
            let updated = Node(id: old.id, parentId: parentID, title: old.title,
                               description: old.description, metadata: old.metadata,
                               childrenCount: old.childrenCount, sortKey: old.sortKey,
                               createdAt: old.createdAt, updatedAt: timestamp)
            nodes[old.id] = updated
            updateCRUDParentCount(old.parentId, timestamp: timestamp)
            updateCRUDParentCount(parentID, timestamp: timestamp)
            return try json(updated)
        }

        return rejection(404, code: "fixture-route-not-found")
    }

    private func updateCRUDParentCount(_ parentID: String?, timestamp: String) {
        guard let parentID, let parent = nodes[parentID] else { return }
        nodes[parentID] = Node(id: parent.id, parentId: parent.parentId, title: parent.title,
                               description: parent.description, metadata: parent.metadata,
                               childrenCount: nodes.values.filter { $0.parentId == parentID }.count,
                               sortKey: parent.sortKey, createdAt: parent.createdAt, updatedAt: timestamp)
    }

    private func nodeRequest(path: String) throws -> HTTPResponse {
        let parts = path.split(separator: "/").map(String.init)
        guard parts.count >= 3, parts[0] == "nodes" else {
            return rejection(404, code: "node-not-found")
        }
        if scenario == "inventory-revoke-node", parts[1] == Self.itemID {
            if parts.count == 3, parts[2] == "details" {
                detailReads += 1
                print("CUBBI_FIXTURE_REVOKE: detailReads=\(detailReads)")
                // Background read-sync may warm this detail before navigation.
                if detailReads > 2 {
                    revoked = true
                    nodes.removeValue(forKey: Self.itemID)
                }
            }
            if revoked { return rejection(403, code: "access-denied") }
        }
        guard let node = nodes[parts[1]] else {
            return rejection(404, code: "node-not-found")
        }

        switch parts[2] {
        case "children" where parts.count == 3:
            return try json(list(parent: node.id))
        case "details" where parts.count == 3:
            return try json(NodeDetails(
                node: node, path: pathTo(node), images: [],
                properties: try quantityPropertiesJSON(nodeID: node.id), reminders: [], history: []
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

    private struct QuantityPatch: Decodable {
        let label: String?
        let value: PropertyValue
    }

    private func quantityPropertiesJSON(nodeID: String) throws -> [JSONValue] {
        guard scenario == "inventory-typed-properties", nodeID == Self.itemID,
              let fixtureQuantity else { return [] }
        return try JSONDecoder().decode([JSONValue].self, from: JSONEncoder().encode([fixtureQuantity]))
    }

    private func quantityPropertyRequest(method: String, path: String,
                                         request: URLRequest) throws -> HTTPResponse? {
        let collection = "/nodes/" + Self.itemID + "/properties"
        let propertyID = "ui-fixture-quantity"
        let resource = collection + "/" + propertyID
        guard path == collection || path == resource else { return nil }
        guard nodes[Self.itemID] != nil else { return rejection(404, code: "node-not-found") }
        switch (method, path) {
        case ("GET", collection):
            return try json(fixtureQuantity.map { [$0] } ?? [])
        case ("POST", collection):
            guard fixtureQuantity == nil else { return rejection(409, code: "fixture-duplicate-property") }
            guard let draft = try? decode(PropertyDraft.self, request: request).validated(),
                  draft.kind == .quantity, draft.value.type == .quantity, draft.label == nil else {
                return rejection(400, code: "validation-error")
            }
            let timestamp = InventoryCalendar.isoInstant(.now)
            let property = NodeProperty(
                id: propertyID, nodeId: Self.itemID, kind: .quantity, label: nil,
                value: draft.value, createdAt: timestamp, updatedAt: timestamp
            )
            fixtureQuantity = property
            return try json(property, status: 201)
        case ("PATCH", resource):
            guard let current = fixtureQuantity else { return rejection(404, code: "property-not-found") }
            guard let patch = try? decode(QuantityPatch.self, request: request),
                  let draft = try? PropertyDraft(kind: current.kind, label: patch.label, value: patch.value).validated(),
                  draft.value.type == current.value.type, draft.label == nil else {
                return rejection(400, code: "validation-error")
            }
            let property = NodeProperty(
                id: current.id, nodeId: current.nodeId, kind: current.kind, label: nil,
                value: draft.value, createdAt: current.createdAt, updatedAt: InventoryCalendar.isoInstant(.now)
            )
            fixtureQuantity = property
            return try json(property)
        case ("DELETE", resource):
            guard fixtureQuantity != nil else { return rejection(404, code: "property-not-found") }
            fixtureQuantity = nil
            return HTTPResponse(data: Data(), statusCode: 204)
        default:
            return rejection(405, code: "fixture-method-not-allowed")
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
