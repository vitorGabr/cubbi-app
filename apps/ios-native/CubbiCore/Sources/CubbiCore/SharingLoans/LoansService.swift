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

    public init(api: APIClient, generation: UInt64) {
        self.api = api
        self.generation = generation
    }

    public func loans() async throws -> LoanList {
        try await api.request(.get, path: "/loans", expectedGeneration: generation)
    }

    public func contacts() async throws -> [LoanPerson] {
        try await api.request(.get, path: "/loans/contacts", expectedGeneration: generation)
    }

    public func activeLoan(nodeId: String) async throws -> Loan? {
        try await api.request(.get, path: nodePath(nodeId) + "/active", expectedGeneration: generation)
    }

    public func lend(nodeId: String, input: CreateLoanInput) async throws -> Loan {
        let name = input.borrowerName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty else { throw SharingLoanError.invalidInput }
        if let id = input.borrowerUserId { _ = try SharingLoanPath.segment(id) }
        if let date = input.dueOn, LoanSchedule.parse(date) == nil { throw SharingLoanError.invalidInput }
        let body = CreateLoanInput(borrowerUserId: input.borrowerUserId, borrowerName: name, dueOn: input.dueOn)
        return try await api.request(.post, path: nodePath(nodeId), body: body, expectedGeneration: generation)
    }

    public func returnLoan(_ id: String) async throws -> Loan {
        try await api.request(.post, path: "/loans/" + SharingLoanPath.segment(id) + "/return", expectedGeneration: generation)
    }

    public func deleteLoan(_ id: String) async throws {
        try await api.requestVoid(.delete, path: "/loans/" + SharingLoanPath.segment(id), expectedGeneration: generation)
    }

    public func reminderTime() async throws -> String {
        struct Preferences: Decodable, Sendable { let reminderTime: String }
        let preferences: Preferences = try await api.request(.get, path: "/me/reminder-preferences", expectedGeneration: generation)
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
        try await api.requestVoid(.post, path: "/nodes/" + SharingLoanPath.segment(nodeId) + "/reminders", body: body, expectedGeneration: generation)
    }

    private func nodePath(_ id: String) throws -> String {
        "/nodes/" + (try SharingLoanPath.segment(id)) + "/loans"
    }
}
