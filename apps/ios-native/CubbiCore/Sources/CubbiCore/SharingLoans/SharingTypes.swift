import Foundation

public enum ShareRole: String, Codable, CaseIterable, Hashable, Sendable {
    case editor, viewer
}

public enum ShareViewerRole: String, Codable, Hashable, Sendable {
    case owner, editor, viewer
}

public enum ShareKind: String, Codable, Hashable, Sendable {
    case home, room
}

public enum ShareInviteState: String, Codable, Hashable, Sendable {
    case pending, accepted, declined, revoked, expired
}

public struct SharePerson: Codable, Sendable, Equatable, Identifiable {
    public let userId: String
    public let name: String
    public let email: String
    public let image: String?
    public var id: String { userId }
}

public struct ShareMember: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let userId: String
    public let name: String
    public let email: String
    public let image: String?
    public let role: ShareRole
    public let nodeIds: [String]
    public let joinedAt: String
}

public struct Share: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let kind: ShareKind
    public let nodeId: String
    public let title: String
    public let metadata: [String: JSONValue]
    public let role: ShareViewerRole
    public let owner: SharePerson
    public let members: [ShareMember]
    public let roomsCount: Int
    public let itemsCount: Int
    public let createdAt: String
}

public struct ShareList: Codable, Sendable, Equatable {
    public let owned: [Share]
    public let joined: [Share]
}

public struct ShareRoom: Codable, Sendable, Equatable, Identifiable {
    public let nodeId: String
    public let title: String
    public let metadata: [String: JSONValue]
    public let itemsCount: Int
    public let shared: Bool
    public let memberIds: [String]
    public let updatedAt: String
    public var id: String { nodeId }
}

public struct ShareInvite: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let code: String
    public let url: String
    public let role: ShareRole
    public let nodeIds: [String]
    public let email: String?
    public let state: ShareInviteState
    public let expiresAt: String
    public let createdAt: String
}

public struct ShareInvitePreview: Codable, Sendable, Equatable, Identifiable {
    public struct SharedPlace: Codable, Sendable, Equatable {
        public let id: String
        public let kind: ShareKind
        public let title: String
        public let metadata: [String: JSONValue]
        public let roomsCount: Int
        public let itemsCount: Int
        public let peopleCount: Int
    }
    public let code: String
    public let state: ShareInviteState
    public let role: ShareRole
    public let expiresAt: String
    public let inviter: SharePerson
    public let share: SharedPlace
    public let alreadyMember: Bool
    public var id: String { code }
}

public struct CreateShareInviteInput: Codable, Sendable {
    public let role: ShareRole
    public let nodeIds: [String]?
    public let email: String?
    public init(role: ShareRole, nodeIds: [String]? = nil, email: String? = nil) {
        self.role = role
        self.nodeIds = nodeIds
        self.email = email
    }
}

public struct UpdateShareMemberInput: Codable, Sendable {
    public let role: ShareRole?
    public let nodeIds: [String]?
    public init(role: ShareRole? = nil, nodeIds: [String]? = nil) {
        self.role = role
        self.nodeIds = nodeIds
    }
}

public enum ShareRequestStatus: String, Codable, Hashable, Sendable {
    case open, found
}

public struct ShareNodeLocation: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let title: String
    public let metadata: [String: JSONValue]
    public let path: [NodePathItem]
    public let lastActor: SharePerson?
    public let lastActivityAt: String
}

public struct ShareRequestReply: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let author: SharePerson
    public let body: String
    public let createdAt: String
}

public struct ShareRequest: Codable, Sendable, Equatable, Identifiable {
    public let id: String
    public let question: String
    public let status: ShareRequestStatus
    public let askedBy: SharePerson
    public let suggestion: ShareNodeLocation?
    public let found: ShareNodeLocation?
    public let resolvedBy: SharePerson?
    public let resolvedAt: String?
    public let repliesCount: Int
    public let replies: [ShareRequestReply]
    public let createdAt: String
}

public enum ShareActivityKind: String, Codable, Hashable, Sendable {
    case created, moved, lent
}

public struct ShareActivity: Codable, Sendable, Equatable {
    public struct ActivityNode: Codable, Sendable, Equatable {
        public let id: String
        public let title: String
        public let metadata: [String: JSONValue]
    }
    public let kind: ShareActivityKind
    public let actor: SharePerson?
    public let node: ActivityNode
    public let place: NodePathItem?
    public let borrowerName: String?
    public let at: String
}

public enum ShareResolution: Sendable {
    case suggestion
    case node(String)
    case withoutLocation
}

public enum SharingLoanError: Error, Sendable, Equatable {
    case invalidIdentifier
    case invalidInput
    case forbidden
    case invalidResponse
    case reconciliationRequired
    case mutationInProgress
}

enum SharingLoanPath {
    static func segment(_ value: String) throws -> String {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_")
        guard !value.isEmpty, value.unicodeScalars.allSatisfy({ allowed.contains($0) }) else {
            throw SharingLoanError.invalidIdentifier
        }
        return value
    }
}
