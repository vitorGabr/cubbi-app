import CryptoKit
import Foundation
import GRDB

public struct NodeScopeState: Sendable, Equatable {
    public let fetchedAt: Date
    public let isComplete: Bool
}

public struct InventoryReadCoverage: Equatable, Sendable {
    public let rootsCurrent: Bool
    public let reachableNodes: Int
    public let knownContainerScopes: Int
    public let pendingContainerScopes: Int
    public let oversizedContainerScopes: Int
    public let cachedDetailNodes: Int
    public let freshDetailNodes: Int

    public var isCurrentForKnownTree: Bool { rootsCurrent && pendingContainerScopes == 0 }
    public var isSearchPartial: Bool { !isCurrentForKnownTree || freshDetailNodes < reachableNodes }
}

struct OwnedScopeSnapshot: Sendable {
    let items: [NodeListItem]
    let revision: Int64
}

public enum NodeStoreError: Error, Equatable, Sendable {
    case invalidAccount
    case accountMismatch
    case closed
    case invalidScope
    case invalidDetails
}

public enum NodeDetailsWriteResult: Sendable, Equatable {
    case saved, stale, unavailable, accessChanged
}

public actor NodeStore {
    public nonisolated let accountID: String
    private var database: DatabaseQueue?
    private let accountDirectory: URL?
    private var revision: Int64

    public init(accountID: String, directory: URL) throws {
        guard !accountID.isEmpty else { throw NodeStoreError.invalidAccount }
        let digest = SHA256.hash(data: Data(accountID.utf8)).map { String(format: "%02x", $0) }.joined()
        var accountDirectory = directory.appendingPathComponent("inventory-" + digest, isDirectory: true)
        try FileManager.default.createDirectory(at: accountDirectory, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try accountDirectory.setResourceValues(values)
        #if os(iOS)
        try FileManager.default.setAttributes(
            [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication],
            ofItemAtPath: accountDirectory.path
        )
        #endif
        let database = try DatabaseQueue(path: accountDirectory.appendingPathComponent("inventory.sqlite").path)
        let revision = try Self.prepare(database, accountID: accountID)
        self.revision = revision
        self.accountID = accountID
        self.accountDirectory = accountDirectory
        self.database = database
    }

    public init(accountID: String) throws {
        guard !accountID.isEmpty else { throw NodeStoreError.invalidAccount }
        let database = try DatabaseQueue()
        let revision = try Self.prepare(database, accountID: accountID)
        self.revision = revision
        self.accountID = accountID
        self.accountDirectory = nil
        self.database = database
    }

    public func reserveRevision() throws -> Int64 {
        _ = try activeDatabase()
        revision += 1
        return revision
    }

    public func containsOwnedNode(_ id: String) throws -> Bool {
        let database = try activeDatabase()
        return try database.read { db in try Self.isReachable(id, db: db) }
    }

    public func ownedNode(_ id: String) throws -> NodeListItem? {
        let database = try activeDatabase()
        return try database.read { db in
            guard try Self.isReachable(id, db: db), let current = try Self.item(id: id, db: db) else {
                return nil
            }
            let ancestors = try Self.currentPath(id, db: db).dropLast()
            return NodeListItem(node: current.node, thumbnailUrl: current.thumbnailUrl, ancestors: Array(ancestors))
        }
    }

    public func validatedRemoteItems(_ items: [NodeListItem]) throws -> [NodeListItem] {
        guard Set(items.map(\.id)).count == items.count else { throw NodeStoreError.invalidScope }
        let database = try activeDatabase()
        return try database.read { db in
            let roots = Set(try Self.list(.roots, db: db).map(\.id))
            return try items.compactMap { item in
                if let current = try Self.item(id: item.id, db: db),
                   try Self.isReachable(item.id, db: db) {
                    let ancestry = try Self.currentPath(current.id, db: db).dropLast()
                    let visible = NodeListItem(node: current.node, thumbnailUrl: current.thumbnailUrl, ancestors: Array(ancestry))
                    if Self.isOlder(item.updatedAt, than: current.updatedAt) || item.updatedAt == current.updatedAt {
                        return visible
                    }
                }
                if item.parentId == nil {
                    guard roots.contains(item.id) else { return nil }
                    return item
                }
                let path = item.ancestors.map(\.id)
                guard let rootID = path.first, roots.contains(rootID), path.last == item.parentId,
                      Set(path).count == path.count, !path.contains(item.id) else { return nil }
                return item
            }
        }
    }

    public static let extrasCacheMaximumAge: TimeInterval = 7 * 24 * 60 * 60
    public static let detailsCacheMaximumAge: TimeInterval = 7 * 24 * 60 * 60

    public func cacheUpcomingReminders(_ reminders: [NodeReminder], limit: Int, revision incomingRevision: Int64? = nil, now: Date = .now) throws {
        let database = try activeDatabase()
        let revision = try incomingRevision ?? reserveRevision()
        let limit = Self.pageLimit(limit)
        try database.write { db in
            let valid = reminders.count <= limit && Set(reminders.map(\.id)).count == reminders.count
            let owned = try Self.allOwned(Set(reminders.map(\.nodeId)), db: db)
            let bytes = valid && owned ? try JSONEncoder().encode(reminders) : nil
            try Self.writeExtra("reminders:" + String(limit), bytes: bytes, revision: revision, now: now, db: db)
        }
    }

    func cacheOwnedUpcomingReminders(_ reminders: [NodeReminder], limit: Int, revision: Int64, now: Date = .now) throws {
        let database = try activeDatabase()
        let limit = Self.pageLimit(limit)
        try database.write { db in
            let valid = reminders.count <= limit && Set(reminders.map(\.id)).count == reminders.count
                && reminders.allSatisfy { !$0.id.isEmpty && !$0.nodeId.isEmpty }
            let bytes = valid ? try JSONEncoder().encode(reminders) : nil
            try Self.writeExtra("reminders:" + String(limit), bytes: bytes, revision: revision, now: now,
                                provenance: Self.ownedEndpointProvenance, db: db)
        }
    }

    public func cachedUpcomingReminders(limit: Int, now: Date = .now) throws -> [NodeReminder]? {
        let database = try activeDatabase()
        let key = "reminders:" + String(Self.pageLimit(limit))
        return try database.write { db in
            guard let bytes = try Self.extraPayload(key, now: now, db: db) else { return nil }
            let values = try JSONDecoder().decode([NodeReminder].self, from: bytes)
            let provenance = try Self.extraProvenance(key, db: db)
            if provenance != Self.ownedEndpointProvenance {
                guard try Self.allOwned(Set(values.map(\.nodeId)), db: db) else {
                    try Self.discardExtraPayload(key, db: db)
                    return nil
                }
            }
            return values
        }
    }

    public func cacheInsights(_ insights: InventoryInsights, revision incomingRevision: Int64? = nil, now: Date = .now) throws {
        let database = try activeDatabase()
        let revision = try incomingRevision ?? reserveRevision()
        try database.write { db in
            let owned = try Self.ownsInsights(insights, db: db)
            let bytes = owned ? try JSONEncoder().encode(insights) : nil
            try Self.writeExtra("insights", bytes: bytes, revision: revision, now: now, db: db)
        }
    }

    func cacheOwnedInsights(_ insights: InventoryInsights, revision: Int64, now: Date = .now) throws {
        let database = try activeDatabase()
        try database.write { db in
            let valid = Self.isValidOwnedInsights(insights)
            let bytes = valid ? try JSONEncoder().encode(insights) : nil
            try Self.writeExtra("insights", bytes: bytes, revision: revision, now: now,
                                provenance: Self.ownedEndpointProvenance, db: db)
        }
    }

    public func cachedInsights(now: Date = .now) throws -> InventoryInsights? {
        let database = try activeDatabase()
        return try database.write { db in
            guard let bytes = try Self.extraPayload("insights", now: now, db: db) else { return nil }
            let value = try JSONDecoder().decode(InventoryInsights.self, from: bytes)
            let provenance = try Self.extraProvenance("insights", db: db)
            let valid: Bool
            if provenance == Self.ownedEndpointProvenance {
                valid = Self.isValidOwnedInsights(value)
            } else {
                valid = try Self.ownsInsights(value, db: db)
            }
            guard valid else {
                try Self.discardExtraPayload("insights", db: db)
                return nil
            }
            return value
        }
    }

    public func invalidateInventoryExtras(nodeID: String? = nil) throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        try database.write { db in
            try Self.invalidateExtras(revision: revision, db: db)
            if let nodeID {
                try Self.invalidateDetails(nodeID, revision: revision, db: db)
            }
        }
    }

    public func recentSearchTerms() throws -> [String] {
        let database = try activeDatabase()
        return try database.read { db in try Self.searchTerms(db) }
    }

    public func rememberSearchTerm(_ input: String) throws -> [String] {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        let term = input.trimmingCharacters(in: .whitespacesAndNewlines)
        let normalized = Self.normalize(term)
        return try database.write { db in
            guard !normalized.isEmpty, term.utf8.count <= 4_096 else { return try Self.searchTerms(db) }
            try db.execute(sql: """
                INSERT INTO recent_search_terms(normalized,term,remembered_revision) VALUES (?,?,?)
                ON CONFLICT(normalized) DO UPDATE SET term=excluded.term, remembered_revision=excluded.remembered_revision
                """, arguments: [normalized,term,revision])
            try db.execute(sql: """
                DELETE FROM recent_search_terms WHERE normalized NOT IN (
                    SELECT normalized FROM recent_search_terms ORDER BY remembered_revision DESC LIMIT 10
                )
                """)
            return try Self.searchTerms(db)
        }
    }

    public func removeSearchTerm(_ input: String) throws -> [String] {
        let database = try activeDatabase()
        let normalized = Self.normalize(input)
        return try database.write { db in
            try db.execute(sql: "DELETE FROM recent_search_terms WHERE normalized=?", arguments: [normalized])
            return try Self.searchTerms(db)
        }
    }

    public func clearSearchTerms() throws -> [String] {
        let database = try activeDatabase()
        return try database.write { db in
            try db.execute(sql: "DELETE FROM recent_search_terms")
            return []
        }
    }

    func authoritativeScopeSnapshot(parentID: String?) throws -> OwnedScopeSnapshot {
        let database = try activeDatabase()
        let scope = Scope.parent(parentID)
        return try database.read { db in
            let revision = try Self.scopeRevision(scope, db: db)
            if let parentID, try !Self.isReachable(parentID, db: db) {
                return .init(items: [], revision: revision)
            }
            return .init(items: try Self.list(scope, db: db), revision: revision)
        }
    }

    public func roots() throws -> [NodeListItem] {
        try readList(scope: .roots)
    }

    public func children(of parentId: String) throws -> [NodeListItem] {
        let database = try activeDatabase()
        return try database.read { db in
            try Self.list(.children(parentId), db: db)
        }
    }

    public func recent(limit: Int, now: Date = .now) throws -> [NodeListItem] {
        let database = try activeDatabase()
        let limit = Self.pageLimit(limit)
        return try database.write { db in
            let key = "owned-recent:" + String(limit)
            if try Self.extraProvenance(key, db: db) == Self.ownedEndpointProvenance {
                guard let bytes = try Self.extraPayload(key, now: now, db: db) else { return [] }
                let items = try JSONDecoder().decode([NodeListItem].self, from: bytes)
                return try Self.canonicalRecent(items, db: db)
            }
            let scope = Scope.recent(limit)
            guard let fetchedAt = try Double.fetchOne(db, sql: "SELECT fetched_at FROM scope_state WHERE scope_key=?", arguments: [scope.key]) else {
                return []
            }
            let age = now.timeIntervalSince1970 - fetchedAt
            guard age >= 0, age <= Self.extrasCacheMaximumAge else { return [] }
            return try Self.list(scope, db: db)
        }
    }

    func reconcileOwnedRecent(_ items: [NodeListItem], limit: Int, revision: Int64, now: Date = .now) throws {
        let limit = Self.pageLimit(limit)
        guard items.count <= limit, Set(items.map(\.id)).count == items.count,
              items.allSatisfy(Self.hasValidPath) else { throw NodeStoreError.invalidScope }
        _ = try reconcile(items, scope: .recent(limit), incomingRevision: revision)
        let database = try activeDatabase()
        try database.write { db in
            try Self.writeExtra("owned-recent:" + String(limit), bytes: try JSONEncoder().encode(items),
                                revision: revision, now: now, provenance: Self.ownedEndpointProvenance,
                                acceptsSameInvalidationRevision: true, db: db)
        }
    }

    public func readCoverage(staleBefore: Date, maximumChildrenPerScope: Int = 500, now: Date = .now) throws -> InventoryReadCoverage {
        let database = try activeDatabase()
        return try database.read { db in
            let current = now.timeIntervalSince1970
            let cutoff = staleBefore.timeIntervalSince1970
            let retained = current - Self.detailsCacheMaximumAge
            let rootCurrent = try Int.fetchOne(db, sql: "SELECT COUNT(*) FROM scope_state WHERE scope_key='roots' AND is_complete=1 AND fetched_at BETWEEN ? AND ?", arguments: [cutoff,current]) == 1
            let counts = try Row.fetchOne(db, sql: Self.syncContainersCTE + """
             SELECT
               (SELECT COUNT(*) FROM reachable) AS reachable_count,
               COUNT(*) AS container_count,
               COALESCE(SUM(CASE WHEN is_complete IS NULL OR is_complete=0 OR fetched_at<? OR fetched_at>? THEN 1 ELSE 0 END),0) AS pending_count,
               COALESCE(SUM(CASE WHEN (is_complete IS NULL OR is_complete=0 OR fetched_at<? OR fetched_at>?) AND children_count>? THEN 1 ELSE 0 END),0) AS oversized_count,
               (SELECT COUNT(*) FROM node_details d JOIN reachable r ON d.node_id=r.id WHERE d.fetched_at BETWEEN ? AND ?) AS detail_count,
               (SELECT COUNT(*) FROM node_details d JOIN reachable r ON d.node_id=r.id WHERE d.fetched_at BETWEEN ? AND ?) AS fresh_detail_count
             FROM containers
             """, arguments: [cutoff,current,cutoff,current,maximumChildrenPerScope,retained,current,cutoff,current])
            return InventoryReadCoverage(
                rootsCurrent: rootCurrent,
                reachableNodes: counts?["reachable_count"] ?? 0,
                knownContainerScopes: counts?["container_count"] ?? 0,
                pendingContainerScopes: counts?["pending_count"] ?? 0,
                oversizedContainerScopes: counts?["oversized_count"] ?? 0,
                cachedDetailNodes: counts?["detail_count"] ?? 0,
                freshDetailNodes: counts?["fresh_detail_count"] ?? 0
            )
        }
    }

    public func nextReadSyncScopeIDs(limit: Int, excluding: Set<String>, staleBefore: Date,
                                     maximumChildrenPerScope: Int = 500, now: Date = .now) throws -> [String] {
        let database = try activeDatabase()
        guard limit > 0 else { return [] }
        return try database.read { db in
            var arguments: StatementArguments = [staleBefore.timeIntervalSince1970, now.timeIntervalSince1970, maximumChildrenPerScope]
            var excluded = ""
            if !excluding.isEmpty {
                excluded = " AND id NOT IN (" + Array(repeating: "?", count: excluding.count).joined(separator: ",") + ")"
                for id in excluding { arguments += [id] }
            }
            arguments += [min(limit, 8)]
            return try String.fetchAll(db, sql: Self.syncContainersCTE + """
             SELECT id FROM containers
             WHERE (is_complete IS NULL OR is_complete=0 OR fetched_at<? OR fetched_at>?) AND children_count<=?
             \(excluded)
             ORDER BY CASE WHEN fetched_at IS NULL THEN 0 WHEN is_complete=0 THEN 1 ELSE 2 END,
                      fetched_at ASC, id ASC LIMIT ?
             """, arguments: arguments)
        }
    }

    public func nextReadSyncDetailIDs(limit: Int, excluding: Set<String>, staleBefore: Date, now: Date = .now) throws -> [String] {
        let database = try activeDatabase()
        guard limit > 0 else { return [] }
        return try database.read { db in
            var arguments: StatementArguments = [staleBefore.timeIntervalSince1970, now.timeIntervalSince1970]
            var excluded = ""
            if !excluding.isEmpty {
                excluded = " AND r.id NOT IN (" + Array(repeating: "?", count: excluding.count).joined(separator: ",") + ")"
                for id in excluding { arguments += [id] }
            }
            arguments += [min(limit, 2)]
            return try String.fetchAll(db, sql: Self.reachableCTE + """
             SELECT r.id FROM reachable r
             LEFT JOIN node_details d ON d.node_id=r.id
             WHERE (d.fetched_at IS NULL OR d.fetched_at<? OR d.fetched_at>?)
             \(excluded)
             ORDER BY CASE WHEN d.fetched_at IS NULL THEN 1 ELSE 0 END, d.fetched_at ASC, r.id ASC LIMIT ?
             """, arguments: arguments)
        }
    }

    public func detailFetchedAt(_ id: String) throws -> Date? {
        let database = try activeDatabase()
        return try database.read { db in
            guard try Self.isReachable(id, db: db),
                  let value = try Double.fetchOne(db, sql: "SELECT fetched_at FROM node_details WHERE node_id=?", arguments: [id]) else { return nil }
            return Date(timeIntervalSince1970: value)
        }
    }

    public func evictExpiredDetails(now: Date = .now, limit: Int = 128) throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        let current = now.timeIntervalSince1970
        try database.write { db in
            let ids = try String.fetchAll(db, sql: """
                SELECT node_id FROM node_details WHERE fetched_at<? OR fetched_at>?
                ORDER BY fetched_at ASC, node_id ASC LIMIT ?
                """, arguments: [current-Self.detailsCacheMaximumAge,current,min(max(0,limit),128)])
            for id in ids { try Self.invalidateDetails(id, revision: revision, db: db) }
        }
    }

    public func scopeStatus(parentId: String?) throws -> NodeScopeState? {
        let database = try activeDatabase()
        let scope = Scope.parent(parentId)
        return try database.read { db in
            if let parentId, try !Self.isReachable(parentId, db: db) { return nil }
            guard let row = try Row.fetchOne(db, sql: "SELECT fetched_at, is_complete FROM scope_state WHERE scope_key = ?", arguments: [scope.key]) else {
                return nil
            }
            return NodeScopeState(
                fetchedAt: Date(timeIntervalSince1970: row["fetched_at"]),
                isComplete: row["is_complete"]
            )
        }
    }

    public func details(for id: String, now: Date = .now) throws -> NodeDetails? {
        let database = try activeDatabase()
        return try database.read { db in
            guard try Self.isReachable(id, db: db),
                  let bytes = try Data.fetchOne(db, sql: "SELECT payload FROM node_details WHERE node_id = ? AND fetched_at BETWEEN ? AND ?", arguments: [id,now.timeIntervalSince1970-Self.detailsCacheMaximumAge,now.timeIntervalSince1970]) else {
                return nil
            }
            let details = try JSONDecoder().decode(NodeDetails.self, from: bytes)
            guard let current = try Self.item(id: id, db: db) else { return nil }
            return NodeDetails(
                node: current.node,
                path: try Self.currentPath(id, db: db),
                images: details.images,
                properties: details.properties,
                reminders: details.reminders,
                history: details.history
            )
        }
    }

    public func search(_ query: String, rootId: String? = nil, limit: Int = 50, offset: Int = 0, now: Date = .now) throws -> NodeSearchResult {
        let database = try activeDatabase()
        let term = Self.normalize(query)
        let limit = Self.pageLimit(limit)
        let offset = max(0, offset)
        guard !term.isEmpty else {
            return NodeSearchResult(data: [], meta: .init(total: 0, limit: limit, offset: offset), source: "device")
        }
        return try database.read { db in
            let filter = try Self.searchFilter(term: term, rootId: rootId, now: now, db: db)
            var arguments = filter.arguments
            arguments += [limit, offset]
            // One candidate/reachability evaluation for count and page, including an empty page.
            let rows = try Row.fetchAll(
                db,
                sql: filter.sql + """
                    SELECT tally.total, n.payload FROM (SELECT COUNT(*) AS total FROM matches) tally
                    LEFT JOIN (
                        SELECT rank, updated_at, id FROM matches
                        ORDER BY rank DESC, updated_at DESC, id ASC LIMIT ? OFFSET ?
                    ) page ON 1 LEFT JOIN nodes n ON n.id=page.id
                    ORDER BY page.rank DESC, page.updated_at DESC, page.id ASC
                    """,
                arguments: arguments
            )
            let total: Int = rows.first?["total"] ?? 0
            let decoder = JSONDecoder()
            var paths: [String: [NodePathItem]] = [:]
            let items = try rows.compactMap { row -> NodeListItem? in
                guard let payload: Data = row["payload"] else { return nil }
                let item = try decoder.decode(NodeListItem.self, from: payload)
                let ancestors = try Self.ancestorPath(item.parentId, cache: &paths, db: db)
                return NodeListItem(node: item.node, thumbnailUrl: item.thumbnailUrl, ancestors: ancestors)
            }
            return NodeSearchResult(data: items, meta: .init(total: total, limit: limit, offset: offset), source: "device")
        }
    }

    @discardableResult
    public func reconcileRoots(_ items: [NodeListItem], revision: Int64? = nil, revokesMembership: Bool = false, expectedScopeRevision: Int64? = nil) throws -> Bool {
        try reconcile(items, scope: .roots, incomingRevision: revision, revokesMembership: revokesMembership, expectedScopeRevision: expectedScopeRevision)
    }

    @discardableResult
    public func reconcileChildren(_ items: [NodeListItem], parentId: String, revision: Int64? = nil, revokesMembership: Bool = false, expectedScopeRevision: Int64? = nil) throws -> Bool {
        try reconcile(items, scope: .children(parentId), incomingRevision: revision, revokesMembership: revokesMembership, expectedScopeRevision: expectedScopeRevision)
    }

    @discardableResult
    public func reconcileRecent(_ items: [NodeListItem], limit: Int, revision: Int64? = nil) throws -> Bool {
        try reconcile(items, scope: .recent(Self.pageLimit(limit)), incomingRevision: revision)
    }

    @discardableResult
    public func saveDetails(_ details: NodeDetails, expectedID: String, revision incomingRevision: Int64? = nil, now: Date = .now) throws -> NodeDetailsWriteResult {
        try Task.checkCancellation()
        guard details.node.id == expectedID, details.path.last?.id == expectedID else {
            throw NodeStoreError.invalidDetails
        }
        let database = try activeDatabase()
        let revision = try incomingRevision ?? reserveRevision()
        return try database.write { db in
            guard revision >= (try Self.accessBarrier(db)) else { return .stale }
            guard try Self.isReachable(expectedID, db: db), let existing = try Self.item(id: expectedID, db: db) else {
                return .unavailable
            }
            guard try !Self.wouldReject(details.node, revision: revision, db: db) else { return .stale }
            let currentPath = try Self.currentPath(expectedID, db: db)
            guard existing.parentId == details.node.parentId,
                  Array(details.path.dropLast()).map(\.id) == currentPath.dropLast().map(\.id) else {
                if try currentPath.contains(where: { try Self.nodeRevision($0.id, db: db) > revision }) {
                    return .stale
                }
                return .accessChanged
            }
            let oldDetailsBytes = try Data.fetchOne(db, sql: "SELECT payload FROM node_details WHERE node_id=?", arguments: [expectedID])
            let oldDetails = try oldDetailsBytes.map { try JSONDecoder().decode(NodeDetails.self, from: $0) }
            if existing.node != details.node || oldDetails.map({ $0.properties != details.properties || $0.reminders != details.reminders }) == true {
                try Self.invalidateExtras(revision: revision, db: db)
            }
            let item = NodeListItem(
                node: details.node,
                thumbnailUrl: details.images.first?.url,
                ancestors: Array(details.path.dropLast())
            )
            let properties = Self.searchableProperties(details.properties)
            guard try Self.upsert(item, properties: properties, revision: revision, db: db) else { return .stale }
            try db.execute(
                sql: "INSERT INTO node_details(node_id, payload, fetched_at) VALUES (?, ?, ?) ON CONFLICT(node_id) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at",
                arguments: [expectedID, try JSONEncoder().encode(details),now.timeIntervalSince1970]
            )
            return .saved
        }
    }

    public func applyCreated(_ node: Node, accessTicket: Int64? = nil) throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        try database.write { db in
            if let accessTicket, accessTicket < (try Self.accessBarrier(db)) { return }
            try Self.invalidateExtras(revision: revision, db: db)
            if let parentId = node.parentId, try !Self.isReachable(parentId, db: db) { return }
            let ancestors = try node.parentId.map { try Self.currentPath($0, db: db) } ?? []
            let old = try Self.item(id: node.id, db: db)
            guard try Self.upsert(NodeListItem(node: node, thumbnailUrl: nil, ancestors: ancestors), properties: nil, revision: revision, db: db) else { return }
            try Self.attach(node.id, scope: .parent(node.parentId), revision: revision, db: db)
            if let old, old.parentId != node.parentId { try Self.pruneUnreachable(db) }
        }
    }

    public func applyUpdated(_ node: Node, accessTicket: Int64? = nil) throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        try database.write { db in
            if let accessTicket, accessTicket < (try Self.accessBarrier(db)) { return }
            try Self.invalidateExtras(revision: revision, db: db)
            guard try Self.isReachable(node.id, db: db), let old = try Self.item(id: node.id, db: db),
                  try !Self.wouldReject(node, revision: revision, db: db) else { return }
            if old.parentId != node.parentId {
                try Self.removeMemberships(node.id, revision: revision, db: db)
                try Self.pruneUnreachable(db)
                return
            }
            _ = try Self.upsert(NodeListItem(node: node, thumbnailUrl: old.thumbnailUrl, ancestors: old.ancestors), properties: nil, revision: revision, db: db)
            try Self.writeScope(.parent(node.parentId), complete: false, revision: revision, db: db)
        }
    }

    public func applyMoved(_ node: Node, accessTicket: Int64? = nil) throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        try database.write { db in
            if let accessTicket, accessTicket < (try Self.accessBarrier(db)) { return }
            try Self.invalidateExtras(revision: revision, db: db)
            guard try Self.isReachable(node.id, db: db), let old = try Self.item(id: node.id, db: db),
                  try !Self.wouldReject(node, revision: revision, db: db) else { return }
            if old.parentId == node.parentId {
                _ = try Self.upsert(NodeListItem(node: node, thumbnailUrl: old.thumbnailUrl, ancestors: old.ancestors), properties: nil, revision: revision, db: db)
                try Self.writeScope(.parent(node.parentId), complete: false, revision: revision, db: db)
                return
            }
            try Self.removeMemberships(node.id, revision: revision, db: db)
            if let parentId = node.parentId, try !Self.isReachable(parentId, db: db) {
                try Self.pruneUnreachable(db)
                return
            }
            let ancestors = try node.parentId.map { try Self.currentPath($0, db: db) } ?? []
            _ = try Self.upsert(NodeListItem(node: node, thumbnailUrl: old.thumbnailUrl, ancestors: ancestors), properties: nil, revision: revision, db: db)
            try Self.attach(node.id, scope: .parent(node.parentId), revision: revision, db: db)
            try Self.pruneUnreachable(db)
        }
    }

    public func removeDeniedOrDeleted(_ id: String) throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        try database.write { db in
            try Self.markAccessBarrier(revision, db: db)
            try Self.invalidateExtras(revision: revision, db: db)
            try Self.purgeSubtree(id, revision: revision, db: db)
        }
    }

    public func purgeAccess() throws {
        let database = try activeDatabase()
        let revision = try reserveRevision()
        try database.write { db in
            try Self.markAccessBarrier(revision, db: db)
            try Self.invalidateExtras(revision: revision, db: db)
            if try Self.hasFTS(db) { try db.execute(sql: "DELETE FROM node_search") }
            try db.execute(sql: "DELETE FROM node_details; DELETE FROM scope_membership; DELETE FROM scope_state; DELETE FROM nodes; DELETE FROM recent_search_terms;")
        }
    }

    public func invalidate() throws {
        let wasActive = database != nil
        database = nil
        guard wasActive, let accountDirectory else { return }
        if FileManager.default.fileExists(atPath: accountDirectory.path) {
            try FileManager.default.removeItem(at: accountDirectory)
        }
    }

    public func closeKeepingCache() {
        database = nil
    }

    private enum Scope: Sendable {
        case roots
        case children(String)
        case recent(Int)

        var key: String {
            switch self {
            case .roots: "roots"
            case .children(let id): "children:" + id
            case .recent(let limit): "recent:" + String(limit)
            }
        }

        static func parent(_ id: String?) -> Self {
            id.map(Self.children) ?? .roots
        }
    }

    private func activeDatabase() throws -> DatabaseQueue {
        guard let database else { throw NodeStoreError.closed }
        return database
    }

    private func readList(scope: Scope) throws -> [NodeListItem] {
        let database = try activeDatabase()
        return try database.read { db in try Self.list(scope, db: db) }
    }

    private func reconcile(_ items: [NodeListItem], scope: Scope, incomingRevision: Int64?, revokesMembership: Bool = false, expectedScopeRevision: Int64? = nil) throws -> Bool {
        try Task.checkCancellation()
        guard Set(items.map(\.id)).count == items.count else { throw NodeStoreError.invalidScope }
        let database = try activeDatabase()
        let revision = try incomingRevision ?? reserveRevision()
        return try database.write { db in
            guard revision >= (try Self.accessBarrier(db)) else { return false }
            let previousRevision = try Self.scopeRevision(scope, db: db)
            if let expectedScopeRevision, previousRevision != expectedScopeRevision { return false }
            guard revision >= previousRevision else { return true }
            if revokesMembership {
                try Self.markAccessBarrier(revision, db: db)
                try Self.invalidateExtras(revision: revision, db: db)
            }
            let hadScope = try Int.fetchOne(db, sql: "SELECT 1 FROM scope_state WHERE scope_key=?", arguments: [scope.key]) != nil
            let accepted: [NodeListItem]
            switch scope {
            case .roots:
                guard items.allSatisfy({ $0.parentId == nil }) else { throw NodeStoreError.invalidScope }
                accepted = items
            case .children(let parentId):
                guard try Self.isReachable(parentId, db: db) else { return false }
                guard items.allSatisfy({ $0.parentId == parentId && $0.id != parentId }) else {
                    throw NodeStoreError.invalidScope
                }
                accepted = items
            case .recent:
                accepted = try items.filter { item in
                    guard try Self.isReachable(item.id, db: db),
                          let current = try Self.item(id: item.id, db: db) else { return false }
                    return current.parentId == item.parentId
                }
            }

            let incomingIDs = Set(accepted.map(\.id))
            let previousRows = try Row.fetchAll(db, sql: "SELECT node_id,position FROM scope_membership WHERE scope_key=? ORDER BY position,node_id", arguments: [scope.key])
            let previousIDs = previousRows.map { row -> String in row["node_id"] }
            let omittedIDs = Set(previousIDs).subtracting(incomingIDs)
            for id in omittedIDs {
                if try Self.nodeRevision(id, db: db) > revision {
                    try Self.writeScope(scope, complete: false, revision: revision, db: db)
                    return true
                }
            }
            // Inspect all conflicts before membership changes, retaining only a
            // bounded chunk of old decoded rows at any moment.
            var extrasChanged = false
            var mayDisconnect = !omittedIDs.isEmpty
            if case .recent = scope {} else { extrasChanged = hadScope && Set(previousIDs) != incomingIDs }
            for start in stride(from: 0, to: accepted.count, by: 250) {
                let chunk = accepted[start..<min(start + 250, accepted.count)]
                let existing = try Self.existingNodes(chunk.map(\.id), db: db)
                for item in chunk {
                    guard let old = existing[item.id] else { continue }
                    if Self.wouldReject(item.node, revision: revision, old: old) {
                        if old.item.parentId != item.parentId || old.item.sortKey != item.sortKey {
                            try Self.writeScope(scope, complete: false, revision: revision, db: db)
                            return true
                        }
                        continue
                    }
                    if old.item.node != item.node { extrasChanged = true }
                    if old.item.parentId != item.parentId { mayDisconnect = true }
                }
            }
            if extrasChanged { try Self.invalidateExtras(revision: revision, db: db) }
            let sameMembership = accepted.map(\.id) == previousIDs && previousRows.enumerated().allSatisfy { entry in
                let position: Int = entry.element["position"]
                return position == entry.offset
            }
            if !sameMembership {
                try db.execute(sql: "DELETE FROM scope_membership WHERE scope_key = ?", arguments: [scope.key])
            }
            let fts = try Self.hasFTS(db)
            let encoder = JSONEncoder()
            for start in stride(from: 0, to: accepted.count, by: 250) {
                let chunk = accepted[start..<min(start + 250, accepted.count)]
                let existing = try Self.existingNodes(chunk.map(\.id), db: db)
                for index in chunk.indices {
                    let item = chunk[index]
                    _ = try Self.upsert(item, properties: nil, revision: revision, old: existing[item.id], fts: fts, encoder: encoder, db: db)
                    if !sameMembership {
                        try db.execute(sql: "INSERT INTO scope_membership(scope_key, node_id, position) VALUES (?, ?, ?)", arguments: [scope.key, item.id, index])
                    }
                }
            }
            try Self.writeScope(scope, complete: accepted.count == items.count, revision: revision, db: db)
            // New nodes/unchanged parents cannot disconnect a previously valid
            // authoritative path. v7 establishes this invariant for old caches.
            if case .recent = scope {} else if mayDisconnect || revokesMembership { try Self.pruneUnreachable(db) }
            return true
        }
    }

    private static func prepare(_ database: DatabaseQueue, accountID: String) throws -> Int64 {
        var migrator = DatabaseMigrator()
        migrator.registerMigration("inventory-v1") { db in
            try db.execute(sql: """
                CREATE TABLE cache_identity (account_id TEXT NOT NULL);
                CREATE TABLE nodes (
                    id TEXT PRIMARY KEY NOT NULL,
                    parent_id TEXT,
                    updated_at TEXT NOT NULL,
                    payload BLOB NOT NULL,
                    normalized_title TEXT NOT NULL,
                    normalized_description TEXT NOT NULL,
                    normalized_properties TEXT NOT NULL
                );
                CREATE INDEX nodes_parent_idx ON nodes(parent_id);
                CREATE TABLE scope_membership (
                    scope_key TEXT NOT NULL,
                    node_id TEXT NOT NULL,
                    position INTEGER NOT NULL,
                    PRIMARY KEY (scope_key, node_id)
                );
                CREATE INDEX scope_order_idx ON scope_membership(scope_key, position);
                CREATE INDEX scope_node_idx ON scope_membership(node_id);
                CREATE TABLE scope_state (
                    scope_key TEXT PRIMARY KEY NOT NULL,
                    fetched_at DOUBLE NOT NULL,
                    is_complete BOOLEAN NOT NULL
                );
                CREATE TABLE node_details (node_id TEXT PRIMARY KEY NOT NULL, payload BLOB NOT NULL);
                """)
            do {
                try db.execute(sql: "CREATE VIRTUAL TABLE node_search USING fts5(title, description, properties, tokenize='trigram')")
            } catch {
                try db.execute(sql: "CREATE TABLE node_search_unavailable (reason TEXT NOT NULL)")
            }
        }
        migrator.registerMigration("inventory-v2") { db in
            try db.execute(sql: """
                ALTER TABLE nodes ADD COLUMN response_revision INTEGER NOT NULL DEFAULT 0;
                ALTER TABLE scope_state ADD COLUMN response_revision INTEGER NOT NULL DEFAULT 0;
                """)
        }
        migrator.registerMigration("inventory-v3") { db in
            try db.execute(sql: """
                CREATE TABLE inventory_extra_snapshots (
                    snapshot_key TEXT PRIMARY KEY NOT NULL,
                    payload BLOB,
                    fetched_at DOUBLE NOT NULL,
                    response_revision INTEGER NOT NULL
                );
                CREATE TABLE inventory_extra_state (
                    id INTEGER PRIMARY KEY CHECK(id=1),
                    invalidated_revision INTEGER NOT NULL
                );
                INSERT INTO inventory_extra_state(id, invalidated_revision) VALUES (1, 0);
                """)
        }
        migrator.registerMigration("inventory-v4") { db in
            try db.execute(sql: """
                CREATE TABLE recent_search_terms (
                    normalized TEXT PRIMARY KEY NOT NULL,
                    term TEXT NOT NULL,
                    remembered_revision INTEGER NOT NULL
                );
                """)
        }
        migrator.registerMigration("inventory-v5") { db in
            try db.execute(sql: """
                ALTER TABLE nodes ADD COLUMN children_count INTEGER NOT NULL DEFAULT 0;
                ALTER TABLE inventory_extra_snapshots ADD COLUMN provenance TEXT NOT NULL DEFAULT 'local-tree';
                """)
            var after: String?
            while true {
                let rows: [Row]
                if let after {
                    rows = try Row.fetchAll(db, sql: "SELECT id,payload FROM nodes WHERE id>? ORDER BY id LIMIT 200", arguments: [after])
                } else {
                    rows = try Row.fetchAll(db, sql: "SELECT id,payload FROM nodes ORDER BY id LIMIT 200")
                }
                guard !rows.isEmpty else { break }
                for row in rows {
                    let id: String = row["id"]
                    let item = try JSONDecoder().decode(NodeListItem.self, from: row["payload"])
                    try db.execute(sql: "UPDATE nodes SET children_count=? WHERE id=?", arguments: [max(0,item.childrenCount),id])
                    after = id
                }
            }
        }
        migrator.registerMigration("inventory-v6") { db in
            try db.execute(sql: """
                ALTER TABLE node_details ADD COLUMN fetched_at DOUBLE NOT NULL DEFAULT 0;
                ALTER TABLE inventory_extra_state ADD COLUMN access_revision INTEGER NOT NULL DEFAULT 0;
                CREATE INDEX node_details_fetched_idx ON node_details(fetched_at);
                """)
        }
        migrator.registerMigration("inventory-v7") { db in
            // Remove any orphan left by earlier cache versions before enabling
            // the additive-only fast path; destructive paths still prune.
            try Self.pruneUnreachable(db)
        }
        try migrator.migrate(database)
        return try database.write { db in
            let existing = try String.fetchAll(db, sql: "SELECT account_id FROM cache_identity")
            if existing.isEmpty {
                try db.execute(sql: "INSERT INTO cache_identity(account_id) VALUES (?)", arguments: [accountID])
            } else if existing != [accountID] {
                throw NodeStoreError.accountMismatch
            }
            let nodeRevision = try Int64.fetchOne(db, sql: "SELECT COALESCE(MAX(response_revision), 0) FROM nodes") ?? 0
            let scopeRevision = try Int64.fetchOne(db, sql: "SELECT COALESCE(MAX(response_revision), 0) FROM scope_state") ?? 0
            let extraRevision = try Int64.fetchOne(db, sql: "SELECT COALESCE(MAX(response_revision), 0) FROM inventory_extra_snapshots") ?? 0
            let barrier = try Int64.fetchOne(db, sql: "SELECT invalidated_revision FROM inventory_extra_state WHERE id=1") ?? 0
            let searchRevision = try Int64.fetchOne(db, sql: "SELECT COALESCE(MAX(remembered_revision), 0) FROM recent_search_terms") ?? 0
            return max(try accessBarrier(db), max(searchRevision, max(max(nodeRevision, scopeRevision), max(extraRevision, barrier))))
        }
    }

    private static let reachableCTE = """
        WITH RECURSIVE reachable(id) AS (
            SELECT n.id FROM scope_membership m
            JOIN nodes n ON n.id = m.node_id
            WHERE m.scope_key = 'roots' AND n.parent_id IS NULL
            UNION
            SELECT n.id FROM reachable r
            JOIN scope_membership m ON m.scope_key = 'children:' || r.id
            JOIN nodes n ON n.id = m.node_id AND n.parent_id = r.id
        )
        """

    private static let syncContainersCTE = reachableCTE + """
        , containers AS (
            SELECT n.id,n.children_count,s.fetched_at,s.is_complete
            FROM reachable r JOIN nodes n ON n.id=r.id
            LEFT JOIN scope_state s ON s.scope_key='children:'||n.id
            WHERE n.children_count>0 OR EXISTS(
                SELECT 1 FROM scope_membership m WHERE m.scope_key='children:'||n.id
            )
        )
        """

    private static func hasValidPath(_ item: NodeListItem) -> Bool {
        guard !item.id.isEmpty else { return false }
        let path = item.ancestors.map(\.id)
        if item.parentId == nil { return path.isEmpty }
        return !path.isEmpty && path.last == item.parentId && Set(path).count == path.count
            && !path.contains(item.id) && path.allSatisfy { !$0.isEmpty }
    }

    private static func canonicalRecent(_ items: [NodeListItem], db: Database) throws -> [NodeListItem] {
        var paths: [String: [NodePathItem]] = [:]
        return try items.map { item in
            guard let current = try Self.item(id: item.id, db: db),
                  try Self.isReachable(item.id, db: db),
                  !Self.isOlder(current.updatedAt, than: item.updatedAt) else { return item }
            let ancestry = try Self.ancestorPath(current.parentId, cache: &paths, db: db)
            return NodeListItem(node: current.node, thumbnailUrl: current.thumbnailUrl, ancestors: ancestry)
        }
    }

    // Follow exactly the same authoritative membership edges as reachableCTE,
    // in reverse. Single-item checks are O(depth), not O(inventory).
    // UNION deduplicates cycles and only an authenticated root terminates a valid path.
    private static func isReachable(_ id: String, db: Database) throws -> Bool {
        (try Int.fetchOne(db, sql: """
            WITH RECURSIVE ancestry(id,parent_id) AS (
                SELECT id,parent_id FROM nodes WHERE id=?
                UNION
                SELECT n.id,n.parent_id FROM ancestry a
                JOIN scope_membership m ON m.scope_key='children:'||a.parent_id AND m.node_id=a.id
                JOIN nodes n ON n.id=a.parent_id
            )
            SELECT 1 FROM ancestry a
            JOIN scope_membership m ON m.scope_key='roots' AND m.node_id=a.id
            WHERE a.parent_id IS NULL LIMIT 1
            """, arguments: [id])) != nil
    }

    private static func item(id: String, db: Database) throws -> NodeListItem? {
        guard let data = try Data.fetchOne(db, sql: "SELECT payload FROM nodes WHERE id = ?", arguments: [id]) else { return nil }
        return try JSONDecoder().decode(NodeListItem.self, from: data)
    }

    private static func list(_ scope: Scope, db: Database) throws -> [NodeListItem] {
        let sql: String
        let arguments: StatementArguments
        switch scope {
        case .roots:
            sql = """
                SELECT n.payload FROM scope_membership m
                JOIN nodes n ON n.id=m.node_id AND n.parent_id IS NULL
                WHERE m.scope_key=? ORDER BY m.position,n.id
                """
            arguments = [scope.key]
        case .children(let parentId):
            guard try isReachable(parentId, db: db) else { return [] }
            sql = """
                SELECT n.payload FROM scope_membership m
                JOIN nodes n ON n.id=m.node_id AND n.parent_id=?
                WHERE m.scope_key=? ORDER BY m.position,n.id
                """
            arguments = [parentId,scope.key]
        case .recent:
            // Recent membership alone cannot authorize a node.
            sql = reachableCTE + """
                SELECT n.payload FROM scope_membership m JOIN nodes n ON n.id=m.node_id
                JOIN reachable r ON r.id=n.id WHERE m.scope_key=? ORDER BY m.position,n.id
                """
            arguments = [scope.key]
        }
        let rows = try Row.fetchAll(db, sql: sql, arguments: arguments)
        var paths: [String: [NodePathItem]] = [:]
        let decoder = JSONDecoder()
        return try rows.compactMap { row in
            let value = try decoder.decode(NodeListItem.self, from: row["payload"])
            switch scope {
            case .roots:
                guard value.parentId == nil else { return nil }
            case .children(let parentId):
                guard value.parentId == parentId else { return nil }
            case .recent:
                break
            }
            let ancestors = try ancestorPath(value.parentId, cache: &paths, db: db)
            return NodeListItem(node: value.node, thumbnailUrl: value.thumbnailUrl, ancestors: ancestors)
        }
    }

    private static func currentPath(_ id: String, db: Database) throws -> [NodePathItem] {
        var paths: [String: [NodePathItem]] = [:]
        return try ancestorPath(id, cache: &paths, db: db)
    }

    // Cache only inside the read transaction. No stored ancestry can outlive a
    // move/revocation; siblings share the exact same canonical parent path.
    private static func ancestorPath(_ id: String?, cache: inout [String: [NodePathItem]], db: Database) throws -> [NodePathItem] {
        guard let id else { return [] }
        if let cached = cache[id] { return cached }
        var steps: [NodePathItem] = []
        var suffix: [NodePathItem] = []
        var next: String? = id
        var visited = Set<String>()
        while let current = next, visited.insert(current).inserted {
            if let cached = cache[current] { suffix = cached; break }
            guard let node = try item(id: current, db: db) else { break }
            steps.append(.init(id: node.id, title: node.title))
            next = node.parentId
        }
        let path = suffix + Array(steps.reversed())
        cache[id] = path
        return path
    }

    private static func writeScope(_ scope: Scope, complete: Bool, revision: Int64, db: Database) throws {
        try db.execute(
            sql: """
            INSERT INTO scope_state(scope_key, fetched_at, is_complete, response_revision) VALUES (?, ?, ?, ?)
            ON CONFLICT(scope_key) DO UPDATE SET fetched_at=excluded.fetched_at, is_complete=excluded.is_complete, response_revision=MAX(response_revision, excluded.response_revision)
            """,
            arguments: [scope.key, Date().timeIntervalSince1970, complete, revision]
        )
    }

    private static func attach(_ id: String, scope: Scope, revision: Int64, db: Database) throws {
        try db.execute(
            sql: """
            INSERT INTO scope_membership(scope_key, node_id, position)
            SELECT ?, ?, COALESCE(MAX(position) + 1, 0) FROM scope_membership WHERE scope_key = ?
            ON CONFLICT(scope_key, node_id) DO NOTHING
            """,
            arguments: [scope.key, id, scope.key]
        )
        try writeScope(scope, complete: false, revision: revision, db: db)
    }

    private static func removeMemberships(_ id: String, revision: Int64, db: Database) throws {
        try invalidateExtras(revision: revision, db: db)
        try db.execute(sql: "UPDATE scope_state SET is_complete = 0, response_revision = MAX(response_revision, ?) WHERE scope_key IN (SELECT scope_key FROM scope_membership WHERE node_id = ?)", arguments: [revision, id])
        try db.execute(sql: "DELETE FROM scope_membership WHERE node_id = ?", arguments: [id])
        try db.execute(sql: "DELETE FROM node_details WHERE node_id = ?", arguments: [id])
    }

    private static func pruneUnreachable(_ db: Database) throws {
        try db.execute(sql: reachableCTE + """
         UPDATE scope_state SET is_complete=0
         WHERE scope_key IN (
             SELECT m.scope_key FROM scope_membership m
             LEFT JOIN nodes n ON n.id=m.node_id
             WHERE m.node_id NOT IN (SELECT id FROM reachable)
                OR (m.scope_key LIKE 'children:%' AND (n.parent_id IS NULL OR n.parent_id <> substr(m.scope_key,10)))
                OR (m.scope_key='roots' AND n.parent_id IS NOT NULL)
         )
         """)
        try db.execute(sql: reachableCTE + """
         DELETE FROM scope_membership
         WHERE (scope_key LIKE 'children:%' AND substr(scope_key,10) NOT IN (SELECT id FROM reachable))
            OR node_id NOT IN (SELECT id FROM reachable)
            OR (scope_key LIKE 'children:%' AND NOT EXISTS (
                SELECT 1 FROM nodes n WHERE n.id=node_id AND n.parent_id=substr(scope_key,10)))
            OR (scope_key='roots' AND EXISTS (SELECT 1 FROM nodes n WHERE n.id=node_id AND n.parent_id IS NOT NULL))
         """)
        try db.execute(sql: reachableCTE + """
         DELETE FROM scope_state WHERE scope_key LIKE 'children:%' AND substr(scope_key,10) NOT IN (SELECT id FROM reachable)
         """)
        try db.execute(sql: reachableCTE + " DELETE FROM node_details WHERE node_id NOT IN (SELECT id FROM reachable)")
        if try hasFTS(db) {
            try db.execute(sql: reachableCTE + " DELETE FROM node_search WHERE rowid IN (SELECT rowid FROM nodes WHERE id NOT IN (SELECT id FROM reachable))")
        }
        try db.execute(sql: reachableCTE + " DELETE FROM nodes WHERE id NOT IN (SELECT id FROM reachable)")
    }

    private static func purgeSubtree(_ id: String, revision: Int64, db: Database) throws {
        let descendants = """
            WITH RECURSIVE denied(id) AS (
                SELECT ?
                UNION
                SELECT n.id FROM nodes n JOIN denied d ON n.parent_id = d.id
            )
            """
        let args: StatementArguments = [id]
        try db.execute(sql: descendants + " UPDATE scope_state SET is_complete=0, response_revision=MAX(response_revision, ?) WHERE scope_key IN (SELECT scope_key FROM scope_membership WHERE node_id IN (SELECT id FROM denied))", arguments: [id, revision])
        try db.execute(sql: descendants + " DELETE FROM scope_membership WHERE node_id IN (SELECT id FROM denied) OR scope_key IN (SELECT 'children:' || id FROM denied)", arguments: args)
        try db.execute(sql: descendants + " DELETE FROM scope_state WHERE scope_key IN (SELECT 'children:' || id FROM denied)", arguments: args)
        try db.execute(sql: descendants + " DELETE FROM node_details WHERE node_id IN (SELECT id FROM denied)", arguments: args)
        if try hasFTS(db) {
            try db.execute(sql: descendants + " DELETE FROM node_search WHERE rowid IN (SELECT rowid FROM nodes WHERE id IN (SELECT id FROM denied))", arguments: args)
        }
        try db.execute(sql: descendants + " DELETE FROM nodes WHERE id IN (SELECT id FROM denied)", arguments: args)
    }

    private static func searchTerms(_ db: Database) throws -> [String] {
        try String.fetchAll(db, sql: "SELECT term FROM recent_search_terms ORDER BY remembered_revision DESC LIMIT 10")
    }

    private static func allOwned(_ ids: Set<String>, db: Database) throws -> Bool {
        let values = Array(ids)
        for start in stride(from: 0, to: values.count, by: 250) {
            let chunk = values[start..<min(start + 250, values.count)]
            let placeholders = Array(repeating: "?", count: chunk.count).joined(separator: ",")
            var arguments: StatementArguments = []
            for id in chunk { arguments += [id] }
            let count = try Int.fetchOne(db, sql: reachableCTE + " SELECT COUNT(*) FROM reachable WHERE id IN (" + placeholders + ")", arguments: arguments) ?? 0
            if count != chunk.count { return false }
        }
        return true
    }

    private static func isValidOwnedInsights(_ insights: InventoryInsights) -> Bool {
        let environments = insights.value.environments
        let ids = Set(environments.map(\.id))
        guard ids.count == environments.count,
              insights.value.totalCents >= 0, insights.value.pricedItems >= 0,
              environments.allSatisfy({
                  $0.environment.parentId == nil && hasValidPath($0.environment)
                      && $0.totalCents >= 0 && $0.pricedItems >= 0
              }),
              insights.deadlines.allSatisfy({ hasValidPath($0.node) }),
              insights.outOfStock.allSatisfy(hasValidPath),
              insights.damaged.allSatisfy(hasValidPath) else { return false }
        var amount: Int64 = 0
        var priced = 0
        for environment in environments {
            let (nextAmount, amountOverflow) = amount.addingReportingOverflow(environment.totalCents)
            let (nextCount, countOverflow) = priced.addingReportingOverflow(environment.pricedItems)
            guard !amountOverflow, !countOverflow else { return false }
            amount = nextAmount
            priced = nextCount
        }
        return amount == insights.value.totalCents && priced == insights.value.pricedItems
    }

    private static func ownsInsights(_ insights: InventoryInsights, db: Database) throws -> Bool {
        let environments = insights.value.environments
        let rootIDs = Set(try String.fetchAll(db, sql: """
            SELECT n.id FROM nodes n JOIN scope_membership m ON n.id=m.node_id
            WHERE m.scope_key='roots' AND n.parent_id IS NULL
            """))
        let environmentIDs = Set(environments.map(\.id))
        guard environmentIDs.count == environments.count,
              environmentIDs.isSubset(of: rootIDs),
              environments.allSatisfy({ $0.environment.parentId == nil && $0.pricedItems >= 0 && $0.totalCents >= 0 }),
              insights.value.totalCents >= 0, insights.value.pricedItems >= 0
        else { return false }
        var total: Int64 = 0
        var priced = 0
        for environment in environments {
            let (amount, amountOverflow) = total.addingReportingOverflow(environment.totalCents)
            let (count, countOverflow) = priced.addingReportingOverflow(environment.pricedItems)
            guard !amountOverflow, !countOverflow else { return false }
            total = amount
            priced = count
        }
        guard total == insights.value.totalCents, priced == insights.value.pricedItems else { return false }
        let referenced = Set(insights.deadlines.map { $0.node.id } + insights.outOfStock.map(\.id) + insights.damaged.map(\.id))
        return try allOwned(referenced, db: db)
    }

    private static let ownedEndpointProvenance = "owned-endpoint-v1"

    private static func writeExtra(_ key: String, bytes: Data?, revision: Int64, now: Date,
                                   provenance: String = "local-tree", acceptsSameInvalidationRevision: Bool = false,
                                   db: Database) throws {
        let barrier = try Int64.fetchOne(db, sql: "SELECT invalidated_revision FROM inventory_extra_state WHERE id=1") ?? 0
        guard revision > barrier || (acceptsSameInvalidationRevision && revision == barrier) else { return }
        try db.execute(sql: """
            INSERT INTO inventory_extra_snapshots(snapshot_key,payload,fetched_at,response_revision,provenance)
            VALUES (?,?,?,?,?)
            ON CONFLICT(snapshot_key) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at,
                response_revision=excluded.response_revision,provenance=excluded.provenance
            WHERE excluded.response_revision >= inventory_extra_snapshots.response_revision
            """, arguments: [key, bytes, now.timeIntervalSince1970, revision,provenance])
    }

    private static func extraProvenance(_ key: String, db: Database) throws -> String? {
        try String.fetchOne(db, sql: "SELECT provenance FROM inventory_extra_snapshots WHERE snapshot_key=?", arguments: [key])
    }

    private static func extraPayload(_ key: String, now: Date, db: Database) throws -> Data? {
        guard let row = try Row.fetchOne(db, sql: "SELECT payload,fetched_at FROM inventory_extra_snapshots WHERE snapshot_key=?", arguments: [key]) else { return nil }
        let payload: Data? = row["payload"]
        let fetchedAt: Double = row["fetched_at"]
        let age = now.timeIntervalSince1970 - fetchedAt
        guard age >= 0, age <= extrasCacheMaximumAge else {
            try discardExtraPayload(key, db: db)
            return nil
        }
        return payload
    }

    private static func discardExtraPayload(_ key: String, db: Database) throws {
        try db.execute(sql: "UPDATE inventory_extra_snapshots SET payload=NULL WHERE snapshot_key=?", arguments: [key])
    }

    private static func accessBarrier(_ db: Database) throws -> Int64 {
        try Int64.fetchOne(db, sql: "SELECT access_revision FROM inventory_extra_state WHERE id=1") ?? 0
    }

    private static func markAccessBarrier(_ revision: Int64, db: Database) throws {
        try db.execute(sql: "UPDATE inventory_extra_state SET access_revision=MAX(access_revision,?) WHERE id=1", arguments: [revision])
    }

    private static func invalidateExtras(revision: Int64, db: Database) throws {
        try db.execute(sql: "UPDATE inventory_extra_state SET invalidated_revision=MAX(invalidated_revision,?) WHERE id=1", arguments: [revision])
        try db.execute(sql: "DELETE FROM inventory_extra_snapshots WHERE response_revision<=?", arguments: [revision])
    }

    private static func invalidateDetails(_ nodeID: String, revision: Int64, db: Database) throws {
        try db.execute(sql: "DELETE FROM node_details WHERE node_id=?", arguments: [nodeID])
        try db.execute(sql: "UPDATE nodes SET normalized_properties='', response_revision=MAX(response_revision,?) WHERE id=?", arguments: [revision,nodeID])
        if try hasFTS(db), let rowID = try Int64.fetchOne(db, sql: "SELECT rowid FROM nodes WHERE id=?", arguments: [nodeID]) {
            try db.execute(sql: "UPDATE node_search SET properties='' WHERE rowid=?", arguments: [rowID])
        }
    }

    private static func scopeRevision(_ scope: Scope, db: Database) throws -> Int64 {
        try Int64.fetchOne(db, sql: "SELECT response_revision FROM scope_state WHERE scope_key=?", arguments: [scope.key]) ?? 0
    }

    private static func nodeRevision(_ id: String, db: Database) throws -> Int64 {
        try Int64.fetchOne(db, sql: "SELECT response_revision FROM nodes WHERE id=?", arguments: [id]) ?? 0
    }

    private static func isOlder(_ candidate: String, than existing: String) -> Bool {
        guard candidate != existing else { return false }
        if candidate.count == existing.count && candidate.hasSuffix("Z") && existing.hasSuffix("Z") {
            return candidate < existing
        }
        let parser = ISO8601DateFormatter()
        func parse(_ value: String) -> Date? {
            parser.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            if let date = parser.date(from: value) { return date }
            parser.formatOptions = [.withInternetDateTime]
            return parser.date(from: value)
        }
        if let left = parse(candidate), let right = parse(existing) { return left < right }
        return candidate < existing
    }

    private static func wouldReject(_ node: Node, revision: Int64, db: Database) throws -> Bool {
        guard let old = try Row.fetchOne(db, sql: "SELECT updated_at, response_revision FROM nodes WHERE id = ?", arguments: [node.id]) else { return false }
        let timestamp: String = old["updated_at"]
        let storedRevision: Int64 = old["response_revision"]
        if isOlder(node.updatedAt, than: timestamp) { return true }
        return !isOlder(timestamp, than: node.updatedAt) && storedRevision > revision
    }

    private struct ExistingNode {
        let item: NodeListItem
        let rowID: Int64
        let updatedAt: String
        let revision: Int64
        let title: String
        let description: String
        let properties: String
        let hadDetails: Bool

        init(row: Row, decoder: JSONDecoder) throws {
            item = try decoder.decode(NodeListItem.self, from: row["payload"])
            rowID = row["local_rowid"]
            updatedAt = row["updated_at"]
            revision = row["response_revision"]
            title = row["normalized_title"]
            description = row["normalized_description"]
            properties = row["normalized_properties"]
            hadDetails = row["had_details"]
        }
    }

    private static func existingNodes(_ ids: [String], db: Database) throws -> [String: ExistingNode] {
        guard !ids.isEmpty else { return [:] }
        let placeholders = Array(repeating: "?", count: ids.count).joined(separator: ",")
        var arguments: StatementArguments = []
        for id in ids { arguments += [id] }
        let rows = try Row.fetchAll(db, sql: """
            SELECT n.rowid AS local_rowid,n.payload,n.updated_at,n.response_revision,
                   n.normalized_title,n.normalized_description,n.normalized_properties,
                   d.node_id IS NOT NULL AS had_details
            FROM nodes n LEFT JOIN node_details d ON d.node_id=n.id
            WHERE n.id IN (\(placeholders))
            """, arguments: arguments)
        var result: [String: ExistingNode] = [:]
        let decoder = JSONDecoder()
        for row in rows {
            let old = try ExistingNode(row: row, decoder: decoder)
            result[old.item.id] = old
        }
        return result
    }

    private static func wouldReject(_ node: Node, revision: Int64, old: ExistingNode) -> Bool {
        if isOlder(node.updatedAt, than: old.updatedAt) { return true }
        return !isOlder(old.updatedAt, than: node.updatedAt) && old.revision > revision
    }

    @discardableResult
    private static func upsert(_ item: NodeListItem, properties: String?, revision: Int64, db: Database) throws -> Bool {
        let old = try existingNodes([item.id], db: db)[item.id]
        return try upsert(item, properties: properties, revision: revision, old: old, fts: hasFTS(db), encoder: JSONEncoder(), db: db)
    }

    @discardableResult
    private static func upsert(_ item: NodeListItem, properties: String?, revision: Int64, old: ExistingNode?, fts: Bool, encoder: JSONEncoder, db: Database) throws -> Bool {
        if let old, wouldReject(item.node, revision: revision, old: old) { return false }
        let retainedProperties = properties ?? (old?.updatedAt == item.updatedAt && old?.hadDetails == true ? old?.properties ?? "" : "")
        if let old, old.updatedAt != item.updatedAt {
            try db.execute(sql: "DELETE FROM node_details WHERE node_id = ?", arguments: [item.id])
        }
        let title = normalize(item.title)
        let description = normalize(item.description ?? "")
        let sameIndex = old.map { $0.title == title && $0.description == description && $0.properties == retainedProperties } ?? false
        if let old, old.item == item, sameIndex {
            // Advance the anti-stale node revision but keep identical payloads,
            // indexed text, and the original detail freshness timestamp.
            if revision > old.revision {
                try db.execute(sql: "UPDATE nodes SET response_revision=? WHERE id=?", arguments: [revision,item.id])
            }
            return true
        }
        try db.execute(
            sql: """
            INSERT INTO nodes(id,parent_id,updated_at,payload,normalized_title,normalized_description,normalized_properties,response_revision,children_count)
            VALUES (?,?,?,?,?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id,updated_at=excluded.updated_at,
                payload=excluded.payload,normalized_title=excluded.normalized_title,
                normalized_description=excluded.normalized_description,normalized_properties=excluded.normalized_properties,response_revision=MAX(response_revision,excluded.response_revision),children_count=excluded.children_count
            """,
            arguments: [item.id, item.parentId, item.updatedAt, try encoder.encode(item), title, description, retainedProperties, revision, max(0,item.childrenCount)]
        )
        if fts && !sameIndex {
            let rowID: Int64?
            if let old { rowID = old.rowID }
            else { rowID = try Int64.fetchOne(db, sql: "SELECT rowid FROM nodes WHERE id = ?", arguments: [item.id]) }
            if let rowID {
                if old != nil { try db.execute(sql: "DELETE FROM node_search WHERE rowid = ?", arguments: [rowID]) }
                try db.execute(sql: "INSERT INTO node_search(rowid,title,description,properties) VALUES (?,?,?,?)", arguments: [rowID, title, description, retainedProperties])
            }
        }
        return true
    }

    private static func hasFTS(_ db: Database) throws -> Bool {
        (try Int.fetchOne(db, sql: "SELECT 1 FROM sqlite_master WHERE type='table' AND name='node_search'")) != nil
    }

    private static func searchFilter(term: String, rootId: String?, now: Date, db: Database) throws -> (sql: String, arguments: StatementArguments) {
        let fts = term.count >= 3 ? try hasFTS(db) : false
        let pattern = "\"" + term.replacingOccurrences(of: "\"", with: "\"\"") + "\""
        let current = now.timeIntervalSince1970
        let earliest = current - detailsCacheMaximumAge
        let rankArguments: StatementArguments = [term,term,earliest,current,term,term,term,earliest,current,term]
        // For broad searches, forward traversal visits each authorized node once
        // instead of building candidate x ancestor pairs. Probe only 513 FTS rows.
        let candidateCount = fts ? try Int.fetchOne(db, sql: """
            SELECT COUNT(*) FROM (SELECT rowid FROM node_search WHERE node_search MATCH ? LIMIT 513)
            """, arguments: [pattern]) ?? 0 : 513
        if candidateCount > 512 || !fts {
            var args: StatementArguments = []
            var sql = reachableCTE
            var scopeFilter = ""
            if let rootId {
                // A scoped tree can seed directly at its root after validating
                // the root's authoritative chain in this same read transaction.
                guard try isReachable(rootId, db: db) else {
                    return ("WITH matches(id,updated_at,rank) AS (SELECT id,updated_at,0 FROM nodes WHERE 0)", [])
                }
                sql = """
                    WITH RECURSIVE reachable(id) AS (
                        SELECT id FROM nodes WHERE id=?
                        UNION
                        SELECT n.id FROM reachable r
                        JOIN scope_membership m ON m.scope_key='children:'||r.id
                        JOIN nodes n ON n.id=m.node_id AND n.parent_id=r.id
                    )
                    """
                args += [rootId]
                scopeFilter = " AND n.id<>?"
            }
            let source = fts ? "node_search CROSS JOIN nodes n ON n.rowid=node_search.rowid" : "nodes n"
            let ftsFilter = fts ? " AND node_search MATCH ?" : ""
            sql += """
                , matches AS MATERIALIZED (
                    SELECT n.id,n.updated_at,
                        CASE WHEN instr(n.normalized_title, ?) > 0 THEN 3
                             WHEN instr(n.normalized_description, ?) > 0 THEN 2
                             WHEN d.fetched_at BETWEEN ? AND ? AND instr(n.normalized_properties, ?) > 0 THEN 1
                             ELSE 0 END AS rank
                    FROM \(source) JOIN reachable r ON r.id=n.id
                    LEFT JOIN node_details d ON d.node_id=n.id
                    WHERE (instr(n.normalized_title, ?) > 0 OR instr(n.normalized_description, ?) > 0 OR (d.fetched_at BETWEEN ? AND ? AND instr(n.normalized_properties, ?) > 0))
                    \(scopeFilter)\(ftsFilter)
                )
                """
            args += rankArguments
            if let rootId { args += [rootId] }
            if fts { args += [pattern] }
            return (sql,args)
        }
        // CROSS JOIN pins FTS as the driving index instead of scanning the full
        // inventory and probing the virtual table once per reachable node.
        let source = fts ? "node_search CROSS JOIN nodes n ON n.rowid=node_search.rowid" : "nodes n"
        let ftsFilter = fts ? " AND node_search MATCH ?" : ""
        let scopedFilter = rootId == nil ? "" : """
            AND c.id<>? AND EXISTS(SELECT 1 FROM ancestry a WHERE a.candidate_id=c.id AND a.id=?)
            """
        let sql = """
            WITH RECURSIVE candidates AS MATERIALIZED (
                SELECT n.id,n.parent_id,n.updated_at,
                    CASE WHEN instr(n.normalized_title, ?) > 0 THEN 3
                         WHEN instr(n.normalized_description, ?) > 0 THEN 2
                         WHEN d.fetched_at BETWEEN ? AND ? AND instr(n.normalized_properties, ?) > 0 THEN 1
                         ELSE 0 END AS rank
                FROM \(source) LEFT JOIN node_details d ON d.node_id=n.id
                WHERE (instr(n.normalized_title, ?) > 0 OR instr(n.normalized_description, ?) > 0 OR (d.fetched_at BETWEEN ? AND ? AND instr(n.normalized_properties, ?) > 0))
                \(ftsFilter)
            ), ancestry(candidate_id,id,parent_id) AS (
                SELECT id,id,parent_id FROM candidates
                UNION
                SELECT a.candidate_id,n.id,n.parent_id FROM ancestry a
                JOIN scope_membership m ON m.scope_key='children:'||a.parent_id AND m.node_id=a.id
                JOIN nodes n ON n.id=a.parent_id
            ), authorized AS (
                SELECT DISTINCT a.candidate_id FROM ancestry a
                JOIN scope_membership m ON m.scope_key='roots' AND m.node_id=a.id
                WHERE a.parent_id IS NULL
            ), matches AS MATERIALIZED (
                SELECT c.id,c.updated_at,c.rank FROM candidates c
                JOIN authorized v ON v.candidate_id=c.id
                WHERE 1=1 \(scopedFilter)
            )
            """
        var args = rankArguments
        if fts { args += [pattern] }
        if let rootId { args += [rootId,rootId] }
        return (sql, args)
    }

    private static func searchableProperties(_ properties: [JSONValue]) -> String {
        properties.compactMap { property in
            guard let value = property["value"] else { return nil }
            switch value["type"]?.stringValue {
            case "text": return value["text"]?.stringValue
            case "list": return value["selected"]?.stringValue
            default: return nil
            }
        }.map(normalize).joined(separator: "\u{1F}")
    }

    private static func normalize(_ value: String) -> String {
        value.folding(options: .diacriticInsensitive, locale: Locale(identifier: "en_US_POSIX"))
            .lowercased()
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private static func pageLimit(_ limit: Int) -> Int {
        min(max(1, limit), 100)
    }
}
