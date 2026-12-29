import Foundation

public struct InventoryExtrasService: Sendable {
    private let api: APIClient
    private let expectedGeneration: UInt64
    private let repository: NodeRepository?
    private let authorization: ScopedNodeAuthorization?

    public init(api: APIClient, expectedGeneration: UInt64, repository: NodeRepository? = nil, authorization: ScopedNodeAuthorization? = nil) {
        self.api = api
        self.expectedGeneration = expectedGeneration
        self.repository = authorization == nil ? repository : nil
        self.authorization = authorization
    }

    public func cachedUpcomingReminders(limit: Int = 5) async throws -> [NodeReminder]? {
        guard let repository, let ticket = try await cacheTicket() else { return nil }
        return try await repository.cachedUpcomingReminders(limit: limit, ticket: ticket)
    }

    public func cachedInsights() async throws -> InventoryInsights? {
        guard let repository, let ticket = try await cacheTicket() else { return nil }
        return try await repository.cachedInsights(ticket: ticket)
    }

    public func properties(nodeID: String) async throws -> [NodeProperty] {
        let path = try Self.nodePath(nodeID) + "/properties"
        let response = try await read(nodeID: nodeID) {
            let result: [NodeProperty] = try await api.request(.get, path: path, expectedGeneration: expectedGeneration)
            guard result.allSatisfy({ $0.nodeId == nodeID }) else { throw InventoryExtraValidationError.invalidResponse }
            return result
        }
        return response.value
    }

    public func createProperty(nodeID: String, draft: PropertyDraft) async throws -> NodeProperty {
        let normalized = try draft.validated()
        let path = try Self.nodePath(nodeID) + "/properties"
        return try await mutation(nodeID: nodeID, operationID: "create-property", body: try Self.encoded(normalized)) {
            let result: NodeProperty = try await api.request(.post, path: path, body: normalized, expectedGeneration: expectedGeneration)
            guard result.nodeId == nodeID, result.kind == normalized.kind else { throw InventoryExtraValidationError.invalidResponse }
            return result
        }
    }

    public func updateProperty(nodeID: String, existing: NodeProperty, draft: PropertyDraft) async throws -> NodeProperty {
        let normalized = try draft.validated()
        guard existing.nodeId == nodeID, existing.kind == normalized.kind, existing.value.type == normalized.value.type else {
            throw InventoryExtraValidationError.propertyTypeChanged
        }
        let path = try Self.nodePath(nodeID) + "/properties/" + Self.validID(existing.id)
        return try await mutation(nodeID: nodeID, operationID: "update-property-" + existing.id, body: try Self.encoded(normalized)) {
            let result: NodeProperty = try await api.request(.patch, path: path,
                body: PropertyInput(label: normalized.label, value: normalized.value), expectedGeneration: expectedGeneration)
            guard result.id == existing.id, result.nodeId == nodeID, result.kind == normalized.kind else {
                throw InventoryExtraValidationError.invalidResponse
            }
            return result
        }
    }

    public func deleteProperty(nodeID: String, propertyID: String) async throws {
        let path = try Self.nodePath(nodeID) + "/properties/" + Self.validID(propertyID)
        try await mutation(nodeID: nodeID, operationID: "delete-property-" + propertyID) {
            try await api.requestVoid(.delete, path: path, expectedGeneration: expectedGeneration)
        }
    }

    public func nodeReminders(nodeID: String) async throws -> [NodeReminder] {
        let path = try Self.nodePath(nodeID) + "/reminders"
        let response = try await read(nodeID: nodeID) {
            let result: [NodeReminder] = try await api.request(.get, path: path, expectedGeneration: expectedGeneration)
            guard result.allSatisfy({ $0.nodeId == nodeID }) else { throw InventoryExtraValidationError.invalidResponse }
            return result
        }
        return response.value
    }

    public func upcomingReminders(limit: Int = 5) async throws -> [NodeReminder] {
        let limit = min(max(1, limit), 100)
        let response = try await read {
            let result: [NodeReminder] = try await api.request(.get, path: "/reminders",
                query: [URLQueryItem(name: "limit", value: String(limit))], expectedGeneration: expectedGeneration)
            return result
        }
        if let repository, let ticket = response.ticket {
            try await repository.cacheUpcomingReminders(response.value, limit: limit, ticket: ticket)
        }
        return response.value
    }

    public func createReminder(nodeID: String, input: ReminderInput) async throws -> NodeReminder {
        let validated = try input.validated()
        guard ReminderKind.manualKinds.contains(validated.kind) else { throw InventoryExtraValidationError.invalidReminderSchedule }
        let path = try Self.nodePath(nodeID) + "/reminders"
        return try await mutation(nodeID: nodeID, operationID: "create-reminder", body: try Self.encoded(validated)) {
            let result: NodeReminder = try await api.request(.post, path: path, body: validated, expectedGeneration: expectedGeneration)
            guard result.nodeId == nodeID else { throw InventoryExtraValidationError.invalidResponse }
            return result
        }
    }

    public func updateReminder(nodeID: String, reminderID: String, input: ReminderInput) async throws -> NodeReminder {
        let path = try Self.nodePath(nodeID) + "/reminders/" + Self.validID(reminderID)
        let normalized = try input.validated()
        return try await mutation(nodeID: nodeID, operationID: "update-reminder-" + reminderID, body: try Self.encoded(normalized)) {
            let result: NodeReminder = try await api.request(.patch, path: path, body: normalized, expectedGeneration: expectedGeneration)
            guard result.id == reminderID, result.nodeId == nodeID else { throw InventoryExtraValidationError.invalidResponse }
            return result
        }
    }

    public func cancelReminder(nodeID: String, reminderID: String) async throws {
        let path = try Self.nodePath(nodeID) + "/reminders/" + Self.validID(reminderID)
        try await mutation(nodeID: nodeID, operationID: "cancel-reminder-" + reminderID) {
            try await api.requestVoid(.delete, path: path, expectedGeneration: expectedGeneration)
        }
    }

    public func reminderPreferences() async throws -> ReminderPreferences {
        if let authorization {
            try await authorization.validate(nodeID: authorization.nodeID, editing: false)
            let preferences: ReminderPreferences = try await api.request(.get, path: "/me/reminder-preferences", expectedGeneration: expectedGeneration)
            try await authorization.validate(nodeID: authorization.nodeID, editing: false)
            return preferences
        }
        let response = try await read {
            let result: ReminderPreferences = try await api.request(.get, path: "/me/reminder-preferences", expectedGeneration: expectedGeneration)
            return result
        }
        return response.value
    }

    public func updateReminderPreferences(_ input: UpdateReminderPreferencesInput) async throws -> ReminderPreferences {
        let normalized = try input.validated()
        return try await mutation {
            try await api.request(.patch, path: "/me/reminder-preferences", body: normalized, expectedGeneration: expectedGeneration)
        }
    }

    public func insights() async throws -> InventoryInsights {
        let response = try await read {
            let result: InventoryInsights = try await api.request(.get, path: "/insights", expectedGeneration: expectedGeneration)
            return result
        }
        if let repository, let ticket = response.ticket {
            try await repository.cacheInsights(response.value, ticket: ticket)
        }
        return response.value
    }

    private func cacheTicket(nodeID: String? = nil) async throws -> InventoryExtrasTicket? {
        guard let repository else { return nil }
        let context = await api.sessionContext()
        guard context.generation == expectedGeneration, let accountID = context.userID else {
            throw NodeRepositoryError.accountChanged
        }
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
        return try await repository.beginExtrasRequest(accountID: accountID, nodeID: nodeID)
    }

    private func validateCacheTicket(_ ticket: InventoryExtrasTicket?) async throws {
        guard let ticket, let repository else { return }
        try await api.validateSession(accountID: ticket.accountID, generation: expectedGeneration)
        try await repository.verifyExtras(ticket)
    }

    private func read<T: Sendable>(nodeID: String? = nil, operation: @Sendable () async throws -> T) async throws -> (value: T, ticket: InventoryExtrasTicket?) {
        if let authorization {
            guard let nodeID else { throw SharingLoanError.forbidden }
            try await authorization.validate(nodeID: nodeID, editing: false)
            let value = try await operation()
            try await authorization.validate(nodeID: nodeID, editing: false)
            return (value, nil)
        }
        let ticket = try await cacheTicket(nodeID: nodeID)
        do {
            let result = try await operation()
            try await validateCacheTicket(ticket)
            return (result, ticket)
        } catch let error as APIError where error.statusCode == 403 || error.statusCode == 404 {
            if let ticket, let repository {
                try await repository.extrasAccessDenied(ticket: ticket, nodeID: nodeID, revokeNodeAccess: true)
            }
            throw error
        }
    }

    private func mutation<T: Sendable>(nodeID: String? = nil, operationID: String? = nil, body: Data? = nil, operation: @Sendable () async throws -> T) async throws -> T {
        if let authorization {
            guard let nodeID, let operationID else { throw SharingLoanError.forbidden }
            return try await authorization.mutate(nodeID: nodeID, operationID: operationID, body: body, operation: operation)
        }
        let ticket = try await cacheTicket(nodeID: nodeID)
        let value: T
        do {
            value = try await operation()
        } catch {
            if let ticket, let repository {
                if let apiError = error as? APIError, apiError.statusCode == 403 || apiError.statusCode == 404 {
                    let revoked = apiError.code == "node-not-found" || apiError.code == "share-access-denied"
                    try await repository.extrasAccessDenied(ticket: ticket, nodeID: nodeID, revokeNodeAccess: revoked)
                } else if Self.mutationOutcomeUncertain(error) {
                    try? await repository.completeExtrasMutation(ticket: ticket, nodeID: nodeID)
                }
            }
            throw error
        }
        if let ticket, let repository {
            try await api.validateSession(accountID: ticket.accountID, generation: expectedGeneration)
            try await repository.completeExtrasMutation(ticket: ticket, nodeID: nodeID)
            try await api.validateSession(accountID: ticket.accountID, generation: expectedGeneration)
        }
        return value
    }

    private static func encoded(_ value: any Encodable & Sendable) throws -> Data {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        return try encoder.encode(value)
    }

    private static func mutationOutcomeUncertain(_ error: any Error) -> Bool {
        guard let apiError = error as? APIError else { return true }
        return apiError.statusCode == 0 || apiError.statusCode == 408 || apiError.statusCode >= 500
    }

    private static func nodePath(_ id: String) throws -> String { try "/nodes/" + validID(id) }

    private static func validID(_ id: String) throws -> String {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_")
        guard !id.isEmpty, id.unicodeScalars.allSatisfy(allowed.contains) else {
            throw InventoryExtraValidationError.invalidIdentifier
        }
        return id
    }
}
