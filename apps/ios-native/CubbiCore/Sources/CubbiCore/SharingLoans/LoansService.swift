import Foundation

public enum LoanStatus: String, Codable, Hashable, Sendable {
    case out, overdue, returned
}

public struct LoanPerson: Codable, Sendable, Equatable, Identifiable {
    public let userId: String?
    public let name: String
    public let image: String?
    public var id: String { userId ?? "name:" + name }
}

public struct Loan: Codable, Sendable, Equatable, Identifiable {
    public struct Item: Codable, Sendable, Equatable {
        public let id: String
        public let title: String
        public let metadata: [String: JSONValue]
        public let path: [NodePathItem]
    }
    public struct Lender: Codable, Sendable, Equatable {
        public let userId: String
        public let name: String
        public let image: String?
    }
    public let id: String
    public let node: Item
    public let borrower: LoanPerson
    public let lentBy: Lender
    public let dueOn: String?
    public let returnedAt: String?
    public let status: LoanStatus
    public let createdAt: String
}

public struct LoanList: Codable, Sendable, Equatable {
    public let lent: [Loan]
    public let borrowed: [Loan]
}

public struct CreateLoanInput: Encodable, Sendable {
    public let borrowerUserId: String?
    public let borrowerName: String
    public let dueOn: String?

    public init(borrowerUserId: String?, borrowerName: String, dueOn: String?) {
        self.borrowerUserId = borrowerUserId
        self.borrowerName = borrowerName
        self.dueOn = dueOn
    }

    private enum CodingKeys: String, CodingKey {
        case borrowerUserId, borrowerName, dueOn
    }

    public func encode(to encoder: any Encoder) throws {
        var values = encoder.container(keyedBy: CodingKeys.self)
        try values.encodeIfPresent(borrowerUserId, forKey: .borrowerUserId)
        try values.encode(borrowerName, forKey: .borrowerName)
        try values.encode(dueOn, forKey: .dueOn)
    }
}

public enum LoanDuePreset: Sendable {
    case week, month
}

public enum LoanSchedule {
    public static var wireCalendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        return calendar
    }

    private static func gregorian(_ calendar: Calendar) -> Calendar {
        var value = Calendar(identifier: .gregorian)
        value.timeZone = calendar.timeZone
        return value
    }

    public static func dateString(_ date: Date, calendar: Calendar = LoanSchedule.wireCalendar) -> String {
        let calendar = gregorian(calendar)
        let components = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", components.year ?? 0, components.month ?? 0, components.day ?? 0)
    }

    public static func parse(_ raw: String, calendar: Calendar = LoanSchedule.wireCalendar) -> Date? {
        let calendar = gregorian(calendar)
        let pieces = raw.split(separator: "-")
        guard pieces.count == 3, pieces[0].count == 4, pieces[1].count == 2, pieces[2].count == 2,
              let year = Int(pieces[0]), let month = Int(pieces[1]), let day = Int(pieces[2]),
              let date = calendar.date(from: DateComponents(year: year, month: month, day: day)),
              dateString(date, calendar: calendar) == raw else { return nil }
        return date
    }

    public static func dueDate(_ preset: LoanDuePreset, now: Date = .now, calendar: Calendar = LoanSchedule.wireCalendar) -> Date? {
        let calendar = gregorian(calendar)
        switch preset {
        case .week: return calendar.date(byAdding: .day, value: 7, to: now)
        case .month: return calendar.date(byAdding: .month, value: 1, to: now)
        }
    }

    public static func upcomingReminder(dueOn: String?, at time: String, now: Date = .now, calendar: Calendar = LoanSchedule.wireCalendar) -> Date? {
        let calendar = gregorian(calendar)
        guard let dueOn, let due = parse(dueOn, calendar: calendar),
              let day = calendar.date(byAdding: .day, value: -1, to: due) else { return nil }
        let pieces = time.split(separator: ":")
        guard pieces.count == 2, let hour = Int(pieces[0]), let minute = Int(pieces[1]),
              (0...23).contains(hour), (0...59).contains(minute),
              let date = calendar.date(bySettingHour: hour, minute: minute, second: 0, of: day), date > now else { return nil }
        return date
    }

    public static func group(_ loans: [Loan], status: LoanStatus) -> [Loan] {
        loans.filter { $0.status == status }.sorted { lhs, rhs in
            if status == .returned { return (lhs.returnedAt ?? "") > (rhs.returnedAt ?? "") }
            if lhs.dueOn == rhs.dueOn { return lhs.createdAt < rhs.createdAt }
            if let l = lhs.dueOn, let r = rhs.dueOn { return l < r }
            return lhs.dueOn != nil
        }
    }
}

public struct LoansService: Sendable {
    private let api: APIClient
    private let generation: UInt64
    private let authorization: ScopedNodeAuthorization?

    public init(api: APIClient, generation: UInt64, authorization: ScopedNodeAuthorization? = nil) {
        self.api = api
        self.generation = generation
        self.authorization = authorization
    }

    public func loans() async throws -> LoanList {
        guard authorization == nil else { throw SharingLoanError.forbidden }
        return try await api.request(.get, path: "/loans", expectedGeneration: generation)
    }

    public func navigationTarget(loanID: String) async throws -> LoanItemDestination {
        guard authorization == nil else { throw SharingLoanError.forbidden }
        _ = try SharingLoanPath.segment(loanID)
        let current = try await loans()
        let matching = (current.lent + current.borrowed).filter { $0.id == loanID }
        let ids = Set(matching.map { $0.node.id })
        guard ids.count == 1, let nodeID = ids.first else { throw SharingLoanError.forbidden }
        let details: NodeDetails = try await api.request(.get,
            path: "/nodes/" + SharingLoanPath.segment(nodeID) + "/details",
            expectedGeneration: generation)
        guard details.node.id == nodeID, details.path.last?.id == nodeID,
              details.path.dropLast().last?.id == details.node.parentId,
              Set(details.path.map(\.id)).count == details.path.count,
              let first = details.path.first else { throw SharingLoanError.invalidResponse }

        // /nodes/roots contains only owned roots on the backend; no shared data is written to personal storage here.
        let roots: [NodeListItem] = try await api.request(.get, path: "/nodes/roots", expectedGeneration: generation)
        if roots.contains(where: { $0.id == first.id && $0.parentId == nil }) {
            try Task.checkCancellation()
            return .personal(nodeID: nodeID, rootID: first.id)
        }

        let sharing = SharingService(api: api, generation: generation)
        let shares = try await sharing.shares()
        let indexed = (shares.owned + shares.joined).compactMap { share -> (Share, Int)? in
            guard let index = details.path.firstIndex(where: { $0.id == share.nodeId }) else { return nil }
            return (share, index)
        }.sorted { $0.1 > $1.1 }
        for (share, _) in indexed {
            try Task.checkCancellation()
            if let verified = try? await sharing.sharedNodeAccess(shareId: share.id, nodeId: nodeID),
               verified.details.node.id == nodeID {
                try Task.checkCancellation()
                return .shared(shareID: share.id, nodeID: nodeID)
            }
        }
        throw SharingLoanError.forbidden
    }

    public func contacts() async throws -> [LoanPerson] {
        if let authorization { try await authorization.validate(nodeID: authorization.nodeID, editing: true) }
        let values: [LoanPerson] = try await api.request(.get, path: "/loans/contacts", expectedGeneration: generation)
        if let authorization { try await authorization.validate(nodeID: authorization.nodeID, editing: true) }
        return values
    }

    public func activeLoan(nodeId: String) async throws -> Loan? {
        if let authorization { try await authorization.validate(nodeID: nodeId, editing: false) }
        let value: Loan? = try await api.request(.get, path: nodePath(nodeId) + "/active", expectedGeneration: generation)
        if let authorization { try await authorization.validate(nodeID: nodeId, editing: false) }
        guard value?.node.id == nil || value?.node.id == nodeId else { throw SharingLoanError.invalidResponse }
        if let value, let authorization { return Self.scoped(value, path: authorization.visiblePath) }
        return value
    }

    public func lend(nodeId: String, input: CreateLoanInput) async throws -> Loan {
        let name = input.borrowerName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty else { throw SharingLoanError.invalidInput }
        if let id = input.borrowerUserId { _ = try SharingLoanPath.segment(id) }
        if let date = input.dueOn, LoanSchedule.parse(date) == nil { throw SharingLoanError.invalidInput }
        let body = CreateLoanInput(borrowerUserId: input.borrowerUserId, borrowerName: name, dueOn: input.dueOn)
        if let authorization {
            let payload = try Self.encoded(body)
            return try await authorization.mutate(nodeID: nodeId, operationID: "lend", body: payload) {
                let loan: Loan = try await api.request(.post, path: nodePath(nodeId), body: body, expectedGeneration: generation)
                guard loan.node.id == nodeId else { throw SharingLoanError.invalidResponse }
                return Self.scoped(loan, path: authorization.visiblePath)
            }
        }
        return try await api.request(.post, path: nodePath(nodeId), body: body, expectedGeneration: generation)
    }

    public func returnLoan(_ id: String) async throws -> Loan {
        let target = "/loans/" + (try SharingLoanPath.segment(id)) + "/return"
        if let authorization {
            guard let current = try await activeLoan(nodeId: authorization.nodeID), current.id == id,
                  current.lentBy.userId == (await api.sessionContext()).userID else { throw SharingLoanError.forbidden }
            return try await authorization.mutate(nodeID: authorization.nodeID, operationID: "return-" + id, body: nil) {
                let result: Loan = try await api.request(.post, path: target, expectedGeneration: generation)
                guard result.id == id, result.node.id == authorization.nodeID else { throw SharingLoanError.invalidResponse }
                return Self.scoped(result, path: authorization.visiblePath)
            }
        }
        return try await api.request(.post, path: target, expectedGeneration: generation)
    }

    public func deleteLoan(_ id: String) async throws {
        guard authorization == nil else { throw SharingLoanError.forbidden }
        try await api.requestVoid(.delete, path: "/loans/" + SharingLoanPath.segment(id), expectedGeneration: generation)
    }

    public func reminderTime() async throws -> String {
        struct Preferences: Decodable, Sendable { let reminderTime: String }
        if let authorization { try await authorization.validate(nodeID: authorization.nodeID, editing: true) }
        let preferences: Preferences = try await api.request(.get, path: "/me/reminder-preferences", expectedGeneration: generation)
        if let authorization { try await authorization.validate(nodeID: authorization.nodeID, editing: true) }
        return preferences.reminderTime
    }

    public func createReturnReminder(nodeId: String, date: Date, timeZone: String = TimeZone.current.identifier) async throws {
        struct Input: Encodable, Sendable {
            let scheduledAt: String
            let timezone: String
            let kind: String
            let repeatDays: [Int]
        }
        let body = Input(scheduledAt: ISO8601DateFormatter().string(from: date), timezone: timeZone, kind: "return", repeatDays: [])
        let target = "/nodes/" + (try SharingLoanPath.segment(nodeId)) + "/reminders"
        if let authorization {
            return try await authorization.mutate(nodeID: nodeId, operationID: "return-reminder", body: Self.encoded(body)) {
                try await api.requestVoid(.post, path: target, body: body, expectedGeneration: generation)
            }
        }
        try await api.requestVoid(.post, path: target, body: body, expectedGeneration: generation)
    }

    private static func scoped(_ loan: Loan, path: [NodePathItem]) -> Loan {
        let visible = Set(path.map(\.id))
        let safe = loan.node.path.filter { visible.contains($0.id) }
        return Loan(id: loan.id, node: .init(id: loan.node.id, title: loan.node.title, metadata: loan.node.metadata, path: safe),
                    borrower: loan.borrower, lentBy: loan.lentBy, dueOn: loan.dueOn,
                    returnedAt: loan.returnedAt, status: loan.status, createdAt: loan.createdAt)
    }

    private static func encoded(_ value: any Encodable & Sendable) throws -> Data {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        return try encoder.encode(value)
    }

    private func nodePath(_ id: String) throws -> String {
        "/nodes/" + (try SharingLoanPath.segment(id)) + "/loans"
    }
}
