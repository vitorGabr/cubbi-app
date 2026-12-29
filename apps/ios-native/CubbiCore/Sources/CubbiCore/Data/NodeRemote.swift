import Foundation

public protocol NodeRemoteService: Sendable {
    func validateAccount(_ accountID: String) async throws
    func roots() async throws -> [NodeListItem]
    func children(of parentId: String) async throws -> [NodeListItem]
    func recent(limit: Int) async throws -> [NodeListItem]
    func details(for id: String) async throws -> NodeDetails
    func search(_ query: String, rootId: String?, limit: Int, offset: Int) async throws -> NodeSearchResult
    func create(_ input: CreateNodeInput) async throws -> Node
    func update(id: String, input: UpdateNodeInput) async throws -> Node
    func move(id: String, input: MoveNodeInput) async throws -> Node
    func delete(id: String) async throws
}

public enum NodeRepositoryError: Error, Equatable, Sendable {
    case closed
    case accountChanged
    case invalidIdentifier
    case invalidResponse
    case superseded
    case mutationInProgress
    case accessDenied
}

public struct NodeRemote: NodeRemoteService {
    private let api: APIClient
    private let expectedGeneration: UInt64

    public init(api: APIClient, expectedGeneration: UInt64) {
        self.api = api
        self.expectedGeneration = expectedGeneration
    }

    public func validateAccount(_ accountID: String) async throws {
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
    }

    public func roots() async throws -> [NodeListItem] {
        try await api.request(.get, path: "/nodes/roots", expectedGeneration: expectedGeneration)
    }

    public func children(of parentId: String) async throws -> [NodeListItem] {
        try await api.request(.get, path: Self.path(parentId) + "/children", expectedGeneration: expectedGeneration)
    }

    public func recent(limit: Int) async throws -> [NodeListItem] {
        try await api.request(.get, path: "/nodes/recent", query: [.init(name: "limit", value: String(limit))], expectedGeneration: expectedGeneration)
    }

    public func details(for id: String) async throws -> NodeDetails {
        try await api.request(.get, path: Self.path(id) + "/details", expectedGeneration: expectedGeneration)
    }

    public func search(_ query: String, rootId: String?, limit: Int, offset: Int) async throws -> NodeSearchResult {
        var parameters = [
            URLQueryItem(name: "q", value: query),
            URLQueryItem(name: "limit", value: String(limit)),
            URLQueryItem(name: "offset", value: String(offset))
        ]
        if let rootId {
            parameters.append(.init(name: "rootId", value: rootId))
        }
        return try await api.request(.get, path: "/nodes/search", query: parameters, expectedGeneration: expectedGeneration)
    }

    public func create(_ input: CreateNodeInput) async throws -> Node {
        try await api.request(.post, path: "/nodes", body: input, expectedGeneration: expectedGeneration)
    }

    public func update(id: String, input: UpdateNodeInput) async throws -> Node {
        try await api.request(.patch, path: Self.path(id), body: input, expectedGeneration: expectedGeneration)
    }

    public func move(id: String, input: MoveNodeInput) async throws -> Node {
        try await api.request(.patch, path: Self.path(id) + "/move", body: input, expectedGeneration: expectedGeneration)
    }

    public func delete(id: String) async throws {
        try await api.requestVoid(.delete, path: Self.path(id), expectedGeneration: expectedGeneration)
    }

    private static func path(_ id: String) throws -> String {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_")
        guard !id.isEmpty, id.unicodeScalars.allSatisfy({ allowed.contains($0) }) else {
            throw NodeRepositoryError.invalidIdentifier
        }
        return "/nodes/" + id
    }
}
