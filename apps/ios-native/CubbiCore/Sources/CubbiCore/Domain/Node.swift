import Foundation

public struct Node: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let parentId: String?
    public let title: String
    public let description: String?
    public let metadata: [String: JSONValue]
    public let childrenCount: Int
    public let sortKey: String
    public let createdAt: String
    public let updatedAt: String

    public init(id: String, parentId: String?, title: String, description: String?, metadata: [String: JSONValue], childrenCount: Int, sortKey: String, createdAt: String, updatedAt: String) {
        self.id = id
        self.parentId = parentId
        self.title = title
        self.description = description
        self.metadata = metadata
        self.childrenCount = childrenCount
        self.sortKey = sortKey
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

public struct NodePathItem: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let title: String

    public init(id: String, title: String) {
        self.id = id
        self.title = title
    }
}

public struct NodeListItem: Codable, Equatable, Identifiable, Sendable {
    public let node: Node
    public let thumbnailUrl: String?
    public let ancestors: [NodePathItem]

    public var id: String { node.id }
    public var parentId: String? { node.parentId }
    public var title: String { node.title }
    public var description: String? { node.description }
    public var metadata: [String: JSONValue] { node.metadata }
    public var childrenCount: Int { node.childrenCount }
    public var sortKey: String { node.sortKey }
    public var createdAt: String { node.createdAt }
    public var updatedAt: String { node.updatedAt }

    private enum CodingKeys: String, CodingKey {
        case thumbnailUrl, ancestors
    }

    public init(node: Node, thumbnailUrl: String?, ancestors: [NodePathItem]) {
        self.node = node
        self.thumbnailUrl = thumbnailUrl
        self.ancestors = ancestors
    }

    public init(from decoder: any Decoder) throws {
        node = try Node(from: decoder)
        let container = try decoder.container(keyedBy: CodingKeys.self)
        thumbnailUrl = try container.decodeIfPresent(String.self, forKey: .thumbnailUrl)
        ancestors = try container.decode([NodePathItem].self, forKey: .ancestors)
    }

    public func encode(to encoder: any Encoder) throws {
        try node.encode(to: encoder)
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(thumbnailUrl, forKey: .thumbnailUrl)
        try container.encode(ancestors, forKey: .ancestors)
    }
}

public struct NodeImage: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let nodeId: String
    public let mimeType: String
    public let sizeBytes: Int
    public let position: Int
    public let url: String
    public let urlExpiresAt: String
    public let createdAt: String

    public init(id: String, nodeId: String, mimeType: String, sizeBytes: Int, position: Int, url: String, urlExpiresAt: String, createdAt: String) {
        self.id = id
        self.nodeId = nodeId
        self.mimeType = mimeType
        self.sizeBytes = sizeBytes
        self.position = position
        self.url = url
        self.urlExpiresAt = urlExpiresAt
        self.createdAt = createdAt
    }
}

public struct NodeMove: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let fromParent: NodePathItem?
    public let toParent: NodePathItem?
    public let movedAt: String

    public init(id: String, fromParent: NodePathItem?, toParent: NodePathItem?, movedAt: String) {
        self.id = id
        self.fromParent = fromParent
        self.toParent = toParent
        self.movedAt = movedAt
    }
}

public struct NodeDetails: Codable, Equatable, Sendable {
    public let node: Node
    public let path: [NodePathItem]
    public let images: [NodeImage]
    public let properties: [JSONValue]
    public let reminders: [JSONValue]
    public let history: [NodeMove]

    public init(node: Node, path: [NodePathItem], images: [NodeImage], properties: [JSONValue], reminders: [JSONValue], history: [NodeMove]) {
        self.node = node
        self.path = path
        self.images = images
        self.properties = properties
        self.reminders = reminders
        self.history = history
    }
}

public struct NodeSearchMeta: Codable, Equatable, Sendable {
    public let total: Int
    public let limit: Int
    public let offset: Int

    public init(total: Int, limit: Int, offset: Int) {
        self.total = total
        self.limit = limit
        self.offset = offset
    }
}

public struct NodeSearchResult: Codable, Equatable, Sendable {
    public let data: [NodeListItem]
    public let meta: NodeSearchMeta
    public let source: String?

    public init(data: [NodeListItem], meta: NodeSearchMeta, source: String? = nil) {
        self.data = data
        self.meta = meta
        self.source = source
    }
}

public struct CreateNodeInput: Encodable, Sendable {
    public let parentId: String?
    public let title: String
    public let description: String?
    public let metadata: [String: JSONValue]?

    public init(parentId: String?, title: String, description: String? = nil, metadata: [String: JSONValue]? = nil) {
        self.parentId = parentId
        self.title = title
        self.description = description
        self.metadata = metadata
    }

    private enum CodingKeys: String, CodingKey { case parentId, title, description, metadata }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(parentId, forKey: .parentId)
        try container.encode(title, forKey: .title)
        try container.encodeIfPresent(description, forKey: .description)
        try container.encodeIfPresent(metadata, forKey: .metadata)
    }
}

public struct UpdateNodeInput: Encodable, Sendable {
    public let title: String?
    public let description: String?
    public let metadata: [String: JSONValue]?
    public let clearDescription: Bool

    public init(title: String? = nil, description: String? = nil, metadata: [String: JSONValue]? = nil, clearDescription: Bool = false) {
        self.title = title
        self.description = description
        self.metadata = metadata
        self.clearDescription = clearDescription
    }

    private enum CodingKeys: String, CodingKey { case title, description, metadata }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encodeIfPresent(title, forKey: .title)
        if clearDescription {
            try container.encodeNil(forKey: .description)
        } else {
            try container.encodeIfPresent(description, forKey: .description)
        }
        try container.encodeIfPresent(metadata, forKey: .metadata)
    }
}

public struct MoveNodeInput: Encodable, Sendable {
    public let parentId: String?
    public let afterId: String?
    public let placeFirst: Bool

    public init(parentId: String?, afterId: String? = nil, placeFirst: Bool = false) {
        self.parentId = parentId
        self.afterId = afterId
        self.placeFirst = placeFirst
    }

    private enum CodingKeys: String, CodingKey { case parentId, afterId }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(parentId, forKey: .parentId)
        if placeFirst {
            try container.encodeNil(forKey: .afterId)
        } else {
            try container.encodeIfPresent(afterId, forKey: .afterId)
        }
    }
}
