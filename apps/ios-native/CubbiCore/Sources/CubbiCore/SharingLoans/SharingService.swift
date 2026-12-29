import Foundation
import CryptoKit

public struct SharingService: Sendable {
    private let api: APIClient
    private let generation: UInt64
    private static let mutationLedger = SharingMutationLedger()

    public init(api: APIClient, generation: UInt64) {
        self.api = api
        self.generation = generation
    }

    public func shares() async throws -> ShareList {
        let list: ShareList = try await api.request(.get, path: "/shares", expectedGeneration: generation)
        let user = try await userID()
        return .init(owned: list.owned.filter { $0.role == .owner && $0.owner.userId == user },
                     joined: list.joined.filter { $0.role != .owner && Self.canView($0, userId: user) })
    }

    public func share(_ id: String) async throws -> Share {
        let share: Share = try await api.request(.get, path: path(id), expectedGeneration: generation)
        guard share.id == id else { throw SharingLoanError.invalidResponse }
        let user = try await userID()
        guard Self.canView(share, userId: user) else { throw SharingLoanError.forbidden }
        return share
    }

    public func createShare(nodeId: String) async throws -> Share {
        _ = try SharingLoanPath.segment(nodeId)
        return try await guardedPost(path: "/shares", body: encoded(["nodeId": nodeId]))
    }

    public func deleteShare(_ id: String) async throws {
        try await api.requestVoid(.delete, path: path(id), expectedGeneration: generation)
    }

    public func rooms(_ shareId: String) async throws -> [ShareRoom] {
        try await scope(shareId).rooms
    }

    private struct AccessScope {
        let share: Share
        let rooms: [ShareRoom]
    }

    private struct MemberGrant: Hashable {
        let memberId: String
        let userId: String
        let role: ShareRole
        let nodeIds: Set<String>
    }

    private struct RoomGrant: Hashable {
        let nodeId: String
        let shared: Bool
        let memberIds: Set<String>
    }

    private static func sameShareGrants(_ initial: Share, _ final: Share) -> Bool {
        func grants(_ value: Share) -> Set<MemberGrant> {
            Set(value.members.map {
                MemberGrant(memberId: $0.id, userId: $0.userId, role: $0.role, nodeIds: Set($0.nodeIds))
            })
        }
        return initial.id == final.id && initial.role == final.role &&
            initial.nodeId == final.nodeId && initial.kind == final.kind &&
            initial.owner.userId == final.owner.userId && grants(initial) == grants(final)
    }

    private static func sameScopeGrants(_ initial: AccessScope, _ final: AccessScope) -> Bool {
        func grants(_ value: AccessScope) -> Set<RoomGrant> {
            Set(value.rooms.map {
                RoomGrant(nodeId: $0.nodeId, shared: $0.shared, memberIds: Set($0.memberIds))
            })
        }
        return sameShareGrants(initial.share, final.share) && grants(initial) == grants(final)
    }

    private func scope(_ shareId: String) async throws -> AccessScope {
        let initial = try await share(shareId)
        let values: [ShareRoom] = try await api.request(.get, path: path(shareId) + "/rooms", expectedGeneration: generation)
        let final = try await share(shareId)
        let user = try await userID()
        guard Self.sameShareGrants(initial, final) else {
            throw SharingLoanError.forbidden
        }
        if final.role == .owner { return AccessScope(share: final, rooms: values) }
        guard let member = final.members.first(where: { $0.userId == user }) else { throw SharingLoanError.forbidden }
        if final.kind == .room { return AccessScope(share: final, rooms: values.filter { $0.shared }) }
        let permitted = values.filter { $0.shared && member.nodeIds.contains($0.nodeId) && $0.memberIds.contains(member.id) }
        return AccessScope(share: final, rooms: permitted)
    }

    private func userID() async throws -> String {
        let context = await api.sessionContext()
        guard context.generation == generation, let user = context.userID else { throw SharingLoanError.forbidden }
        return user
    }

    private static func canView(_ share: Share, userId: String) -> Bool {
        if share.role == .owner { return share.owner.userId == userId }
        return share.members.contains { $0.userId == userId && $0.role.rawValue == share.role.rawValue }
    }

    public func setRoom(shareId: String, nodeId: String, shared: Bool) async throws -> [ShareRoom] {
        try await api.request(.put, path: path(shareId) + "/rooms/" + SharingLoanPath.segment(nodeId),
                              body: ["shared": shared], expectedGeneration: generation)
    }

    public func updateMember(shareId: String, memberId: String, input: UpdateShareMemberInput) async throws -> Share {
        for id in input.nodeIds ?? [] { _ = try SharingLoanPath.segment(id) }
        return try await api.request(.patch, path: path(shareId) + "/members/" + SharingLoanPath.segment(memberId), body: input, expectedGeneration: generation)
    }

    public func removeMember(shareId: String, memberId: String) async throws {
        try await api.requestVoid(.delete, path: path(shareId) + "/members/" + SharingLoanPath.segment(memberId), expectedGeneration: generation)
    }

    public func invites(_ shareId: String) async throws -> [ShareInvite] {
        try await api.request(.get, path: path(shareId) + "/invites", expectedGeneration: generation)
    }

    public func createInvite(shareId: String, input: CreateShareInviteInput) async throws -> ShareInvite {
        for id in input.nodeIds ?? [] { _ = try SharingLoanPath.segment(id) }
        let normalized = CreateShareInviteInput(role: input.role, nodeIds: input.nodeIds.map { Array(Set($0)).sorted() }, email: input.email?.trimmingCharacters(in: .whitespacesAndNewlines))
        return try await guardedPost(path: path(shareId) + "/invites", body: encoded(normalized))
    }

    public func resendInvite(shareId: String, inviteId: String) async throws -> ShareInvite {
        try await guardedPost(path: path(shareId) + "/invites/" + SharingLoanPath.segment(inviteId) + "/resend")
    }

    public func myInvites() async throws -> [ShareInvitePreview] {
        try await api.request(.get, path: "/invites", expectedGeneration: generation)
    }

    public func previewInvite(_ code: String) async throws -> ShareInvitePreview {
        try await api.request(.get, path: invitePath(code), expectedGeneration: generation)
    }

    public func acceptInvite(_ code: String) async throws -> Share {
        try await guardedPost(path: invitePath(code) + "/accept")
    }

    public func declineInvite(_ code: String) async throws {
        let target = try invitePath(code) + "/decline"
        let key = mutationKey(path: target, body: nil)
        try await Self.mutationLedger.begin(key)
        do {
            try await api.requestVoid(.post, path: target, expectedGeneration: generation)
            await Self.mutationLedger.finish(key, uncertain: false)
        } catch {
            let uncertain = Self.isAmbiguous(error)
            await Self.mutationLedger.finish(key, uncertain: uncertain)
            if uncertain { throw SharingLoanError.reconciliationRequired }
            throw error
        }
    }

    public func requests(shareId: String, status: ShareRequestStatus? = nil) async throws -> [ShareRequest] {
        let access = try await scope(shareId)
        let query = status.map { [URLQueryItem(name: "status", value: $0.rawValue)] } ?? []
        let result: [ShareRequest] = try await api.request(.get, path: path(shareId) + "/requests", query: query, expectedGeneration: generation)
        let final = try await scope(shareId)
        guard Self.sameScopeGrants(access, final) else { throw SharingLoanError.forbidden }
        return result.map { Self.sanitized($0, access: final) }
    }

    public func request(shareId: String, requestId: String) async throws -> ShareRequest {
        let access = try await scope(shareId)
        let result: ShareRequest = try await api.request(.get, path: requestPath(shareId, requestId), expectedGeneration: generation)
        guard result.id == requestId else { throw SharingLoanError.invalidResponse }
        let final = try await scope(shareId)
        guard Self.sameScopeGrants(access, final) else { throw SharingLoanError.forbidden }
        return Self.sanitized(result, access: final)
    }

    private static func sanitized(_ request: ShareRequest, access: AccessScope) -> ShareRequest {
        func visible(_ location: ShareNodeLocation?) -> ShareNodeLocation? {
            guard let location else { return nil }
            let includesNode = location.path.last?.id == location.id
            let fullPath = includesNode ? location.path : location.path + [.init(id: location.id, title: location.title)]
            guard permits(nodeId: location.id, path: fullPath, share: access.share, rooms: access.rooms) else { return nil }
            let clipped = trimmed(fullPath, access: access)
            return ShareNodeLocation(id: location.id, title: location.title, metadata: location.metadata,
                                     path: includesNode ? clipped : Array(clipped.dropLast()),
                                     lastActor: location.lastActor, lastActivityAt: location.lastActivityAt)
        }
        return ShareRequest(id: request.id, question: request.question, status: request.status, askedBy: request.askedBy,
                            suggestion: visible(request.suggestion), found: visible(request.found), resolvedBy: request.resolvedBy,
                            resolvedAt: request.resolvedAt, repliesCount: request.repliesCount, replies: request.replies, createdAt: request.createdAt)
    }

    public func createRequest(shareId: String, question: String) async throws -> ShareRequest {
        let text = question.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, text.utf16.count <= 200 else { throw SharingLoanError.invalidInput }
        return try await guardedPost(path: path(shareId) + "/requests", body: encoded(["question": text]))
    }

    public func reply(shareId: String, requestId: String, body: String) async throws -> ShareRequest {
        let text = body.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, text.utf16.count <= 1_000 else { throw SharingLoanError.invalidInput }
        return try await guardedPost(path: requestPath(shareId, requestId) + "/replies", body: encoded(["body": text]))
    }

    public func resolve(shareId: String, requestId: String, resolution: ShareResolution) async throws -> ShareRequest {
        let body: [String: JSONValue]
        switch resolution {
        case .suggestion: body = [:]
        case .node(let nodeId): body = ["nodeId": .string(try SharingLoanPath.segment(nodeId))]
        case .withoutLocation: body = ["nodeId": .null]
        }
        return try await guardedPost(path: requestPath(shareId, requestId) + "/found", body: encoded(body))
    }

    public func activity(shareId: String, limit: Int = 50) async throws -> [ShareActivity] {
        guard (1...100).contains(limit) else { throw SharingLoanError.invalidInput }
        let access = try await scope(shareId)
        let entries: [ShareActivity] = try await api.request(.get, path: path(shareId) + "/activity", query: [.init(name: "limit", value: String(limit))], expectedGeneration: generation)
        var paths: [String: [NodePathItem]] = [:]
        if access.share.role != .owner {
            let ids = Array(Set(entries.prefix(limit).map { $0.node.id }))
            for offset in stride(from: 0, to: ids.count, by: 4) {
                let batch = Array(ids[offset..<min(offset + 4, ids.count)])
                await withTaskGroup(of: (String, NodeDetails?).self) { tasks in
                    for id in batch {
                        tasks.addTask {
                            let detail: NodeDetails? = try? await api.request(.get, path: "/nodes/" + SharingLoanPath.segment(id) + "/details", expectedGeneration: generation)
                            return (id, detail)
                        }
                    }
                    for await (id, detail) in tasks {
                        if let detail, detail.node.id == id { paths[id] = detail.path }
                    }
                }
            }
        }
        let final = try await scope(shareId)
        guard Self.sameScopeGrants(access, final), !Task.isCancelled else { throw SharingLoanError.forbidden }
        if final.share.role == .owner { return Array(entries.prefix(limit)) }
        return entries.prefix(limit).compactMap { entry in
            guard let path = paths[entry.node.id],
                  Self.permits(nodeId: entry.node.id, path: path, share: final.share, rooms: final.rooms) else { return nil }
            let clipped = Self.trimmed(path, access: final)
            let safePlace = entry.place.flatMap { candidate in clipped.contains(where: { $0.id == candidate.id }) ? candidate : nil }
            return ShareActivity(kind: entry.kind, actor: entry.actor, node: entry.node, place: safePlace, borrowerName: entry.borrowerName, at: entry.at)
        }
    }

    public func sharedNodeDetails(shareId: String, nodeId: String) async throws -> NodeDetails {
        let access = try await scope(shareId)
        let details: NodeDetails = try await api.request(.get, path: "/nodes/" + SharingLoanPath.segment(nodeId) + "/details", expectedGeneration: generation)
        let final = try await scope(shareId)
        guard Self.sameScopeGrants(access, final),
              details.node.id == nodeId,
              Self.permits(nodeId: nodeId, path: details.path, share: final.share, rooms: final.rooms) else {
            throw SharingLoanError.forbidden
        }
        if final.share.role == .owner { return details }
        let clipped = Self.trimmed(details.path, access: final)
        let visibleIDs = Set(clipped.map(\.id))
        let history = details.history.filter { movement in
            [movement.fromParent, movement.toParent].compactMap { $0 }.allSatisfy { visibleIDs.contains($0.id) }
        }
        let noOutsideParent = Self.trimmedNode(details.node, visibleIDs: visibleIDs)
        return NodeDetails(node: noOutsideParent, path: clipped, images: details.images, properties: details.properties, reminders: details.reminders, history: history)
    }

    public func sharedChildren(shareId: String, parent: NodeDetails) async throws -> [NodeListItem] {
        let access = try await scope(shareId)
        guard Self.permits(nodeId: parent.node.id, path: parent.path, share: access.share, rooms: access.rooms) else {
            throw SharingLoanError.forbidden
        }
        let children: [NodeListItem] = try await api.request(.get, path: "/nodes/" + SharingLoanPath.segment(parent.node.id) + "/children", expectedGeneration: generation)
        let final = try await scope(shareId)
        guard Self.sameScopeGrants(access, final),
              Self.permits(nodeId: parent.node.id, path: parent.path, share: final.share, rooms: final.rooms) else {
            throw SharingLoanError.forbidden
        }
        return children.compactMap { child in
            let fullPath = child.ancestors + [.init(id: child.id, title: child.title)]
            guard child.parentId == parent.node.id, child.ancestors.last?.id == parent.node.id,
                  Self.permits(nodeId: child.id, path: fullPath, share: final.share, rooms: final.rooms) else { return nil }
            if final.share.role == .owner { return child }
            let clipped = Self.trimmed(fullPath, access: final)
            return NodeListItem(node: Self.trimmedNode(child.node, visibleIDs: Set(clipped.map(\.id))),
                                thumbnailUrl: child.thumbnailUrl, ancestors: Array(clipped.dropLast()))
        }
    }

    private static func trimmed(_ path: [NodePathItem], access: AccessScope) -> [NodePathItem] {
        guard access.share.role != .owner else { return path }
        guard let start = path.firstIndex(where: { $0.id == access.share.nodeId }) else { return [] }
        return Array(path[start...])
    }

    private static func trimmedNode(_ node: Node, visibleIDs: Set<String>) -> Node {
        guard let parent = node.parentId, !visibleIDs.contains(parent) else { return node }
        return Node(id: node.id, parentId: nil, title: node.title, description: node.description, metadata: node.metadata,
                    childrenCount: node.childrenCount, sortKey: node.sortKey, createdAt: node.createdAt, updatedAt: node.updatedAt)
    }

    private func encoded(_ value: any Encodable & Sendable) throws -> Data {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        return try encoder.encode(value)
    }

    private func mutationKey(path: String, body: Data?) -> SharingMutationLedger.Key {
        let hash = SHA256.hash(data: body ?? Data()).map { String(format: "%02x", $0) }.joined()
        return .init(api: ObjectIdentifier(api), generation: generation, path: path, digest: hash)
    }

    private func guardedPost<T: Decodable & Sendable>(path: String, body: Data? = nil) async throws -> T {
        let key = mutationKey(path: path, body: body)
        try await Self.mutationLedger.begin(key)
        do {
            let result: T = try await api.requestEncoded(.post, path: path, body: body, expectedGeneration: generation)
            await Self.mutationLedger.finish(key, uncertain: false)
            return result
        } catch {
            let uncertain = Self.isAmbiguous(error)
            await Self.mutationLedger.finish(key, uncertain: uncertain)
            if uncertain { throw SharingLoanError.reconciliationRequired }
            throw error
        }
    }

    private static func isAmbiguous(_ error: Error) -> Bool {
        if let response = error as? APIError {
            return response.statusCode == 0 || response.statusCode == 408 || response.statusCode >= 500
        }
        return true
    }

    public static func permits(nodeId: String, path: [NodePathItem], share: Share, rooms: [ShareRoom]) -> Bool {
        guard path.last?.id == nodeId, Set(path.map(\.id)).count == path.count else { return false }
        if share.role == .owner {
            return path.contains { $0.id == share.nodeId }
        }
        if share.kind == .room {
            return path.contains { $0.id == share.nodeId }
        }
        guard let rootIndex = path.firstIndex(where: { $0.id == share.nodeId }), rootIndex + 1 < path.count else { return false }
        let roomId = path[rootIndex + 1].id
        return rooms.contains { $0.nodeId == roomId && $0.shared }
    }

    private func path(_ id: String) throws -> String {
        "/shares/" + (try SharingLoanPath.segment(id))
    }

    private func requestPath(_ shareId: String, _ requestId: String) throws -> String {
        try path(shareId) + "/requests/" + SharingLoanPath.segment(requestId)
    }

    private func invitePath(_ code: String) throws -> String {
        guard let code = DeepLink.inviteCode(code) else { throw SharingLoanError.invalidIdentifier }
        return "/invites/" + code
    }
}

private actor SharingMutationLedger {
    struct Key: Hashable, Sendable {
        let api: ObjectIdentifier
        let generation: UInt64
        let path: String
        let digest: String
    }
    private enum State: Equatable { case pending, uncertain }
    private var states: [Key: State] = [:]

    func begin(_ key: Key) throws {
        states = states.filter { $0.key.api != key.api || $0.key.generation == key.generation }
        if let state = states[key] {
            throw state == .uncertain ? SharingLoanError.reconciliationRequired : SharingLoanError.mutationInProgress
        }
        states[key] = .pending
    }

    func finish(_ key: Key, uncertain: Bool) {
        if uncertain { states[key] = .uncertain }
        else { states.removeValue(forKey: key) }
    }
}
