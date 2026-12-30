import Foundation

public enum ReminderKind: String, CaseIterable, Codable, Sendable {
    case confirm, `return`, expiry, warranty
    public static var manualKinds: [Self] { [.confirm, .return, .expiry] }
}

public enum ReminderStatus: String, Codable, Sendable {
    case active, cancelled, completed
}

public struct NodeReminder: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let nodeId: String
    public let nodeTitle: String
    public let scheduledAt: String
    public let timezone: String
    public let kind: ReminderKind
    public let repeatDays: [Int]
    public let status: ReminderStatus
    public let nextTriggerAt: String?
    public let lastSentAt: String?
    public let createdAt: String
    public let updatedAt: String

    public var triggerAt: String { nextTriggerAt ?? scheduledAt }

    public init(id: String, nodeId: String, nodeTitle: String, scheduledAt: String, timezone: String,
                kind: ReminderKind, repeatDays: [Int], status: ReminderStatus, nextTriggerAt: String? = nil,
                lastSentAt: String? = nil, createdAt: String, updatedAt: String) {
        self.id = id
        self.nodeId = nodeId
        self.nodeTitle = nodeTitle
        self.scheduledAt = scheduledAt
        self.timezone = timezone
        self.kind = kind
        self.repeatDays = repeatDays
        self.status = status
        self.nextTriggerAt = nextTriggerAt
        self.lastSentAt = lastSentAt
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }

    public init(json: JSONValue) throws {
        self = try JSONDecoder().decode(Self.self, from: JSONEncoder().encode(json))
    }
}

public struct ReminderInput: Codable, Equatable, Sendable {
    public let scheduledAt: String
    public let timezone: String
    public let kind: ReminderKind
    public let repeatDays: [Int]

    public init(scheduledAt: String, timezone: String, kind: ReminderKind, repeatDays: [Int]) {
        self.scheduledAt = scheduledAt
        self.timezone = timezone
        self.kind = kind
        self.repeatDays = repeatDays
    }

    public func validated(now: Date = .now) throws -> Self {
        guard let date = InventoryCalendar.instant(scheduledAt), date > now,
              TimeZone(identifier: timezone) != nil,
              repeatDays.allSatisfy({ (0...6).contains($0) }),
              Set(repeatDays).count == repeatDays.count else {
            throw InventoryExtraValidationError.invalidReminderSchedule
        }
        return Self(scheduledAt: scheduledAt, timezone: timezone, kind: kind, repeatDays: repeatDays.sorted())
    }
}

public struct ReminderPreferences: Codable, Equatable, Sendable {
    public let reminderTime: String
    public let timezone: String

    public init(reminderTime: String, timezone: String) {
        self.reminderTime = reminderTime
        self.timezone = timezone
    }
}

public struct UpdateReminderPreferencesInput: Codable, Equatable, Sendable {
    public let reminderTime: String?
    public let timezone: String?

    public init(reminderTime: String? = nil, timezone: String? = nil) {
        self.reminderTime = reminderTime
        self.timezone = timezone
    }

    public func validated() throws -> Self {
        guard reminderTime != nil || timezone != nil,
              reminderTime.map({ ReminderSchedule.parseClock($0) != nil }) ?? true,
              timezone.map({ TimeZone(identifier: $0) != nil }) ?? true else {
            throw InventoryExtraValidationError.invalidReminderPreferences
        }
        return self
    }
}

public enum ReminderPreset: String, CaseIterable, Sendable {
    case today, tomorrow, in30Days
}

public struct ReminderDue: Equatable, Sendable {
    public enum Relative: Equatable, Sendable { case overdue, today, tomorrow, inDays(Int), later }
    public let relative: Relative
    public let date: Date
    public var urgent: Bool { relative == .overdue || relative == .today }
}

public enum ReminderSchedule {
    public static let defaultTime = "09:00"

    public static func parseClock(_ value: String) -> DateComponents? {
        let pieces = value.split(separator: ":", omittingEmptySubsequences: false)
        guard pieces.count == 2, pieces.allSatisfy({ $0.count == 2 }),
              pieces.allSatisfy({ $0.utf8.allSatisfy { (48...57).contains($0) } }),
              let hour = Int(pieces[0]), (0..<24).contains(hour),
              let minute = Int(pieces[1]), (0..<60).contains(minute) else { return nil }
        return DateComponents(hour: hour, minute: minute)
    }

    public static func clock(_ date: Date, calendar: Calendar = InventoryCalendar.gregorian()) -> String {
        let values = calendar.dateComponents([.hour, .minute], from: date)
        return String(format: "%02d:%02d", values.hour ?? 9, values.minute ?? 0)
    }

    public static func applyingClock(_ time: String, to day: Date, calendar: Calendar = InventoryCalendar.gregorian()) -> Date? {
        let clock = parseClock(time) ?? parseClock(defaultTime)
        guard let hour = clock?.hour, let minute = clock?.minute else { return nil }
        let midnight = calendar.startOfDay(for: day)
        guard let date = calendar.date(bySettingHour: hour, minute: minute, second: 0, of: midnight,
                                       matchingPolicy: .nextTimePreservingSmallerComponents,
                                       repeatedTimePolicy: .first, direction: .forward),
              calendar.isDate(date, inSameDayAs: day) else { return nil }
        return date
    }

    public static func date(for preset: ReminderPreset, now: Date, time: String, calendar: Calendar = InventoryCalendar.gregorian()) -> Date? {
        let offset: Int
        switch preset {
        case .today: offset = 0
        case .tomorrow: offset = 1
        case .in30Days: offset = 30
        }
        guard let day = calendar.date(byAdding: .day, value: offset, to: now) else { return nil }
        return applyingClock(time, to: day, calendar: calendar)
    }

    public static func nextRepeat(now: Date, time: String, weekdays: Set<Int>, calendar: Calendar = InventoryCalendar.gregorian()) -> Date? {
        guard !weekdays.isEmpty, weekdays.allSatisfy({ (0...6).contains($0) }) else { return nil }
        for offset in 0...7 {
            guard let day = calendar.date(byAdding: .day, value: offset, to: now),
                  weekdays.contains(calendar.component(.weekday, from: day) - 1),
                  let trigger = applyingClock(time, to: day, calendar: calendar),
                  trigger > now else { continue }
            return trigger
        }
        return nil
    }

    public static func due(_ value: String, now: Date = .now, calendar: Calendar = InventoryCalendar.gregorian()) -> ReminderDue? {
        guard let date = InventoryCalendar.instant(value),
              let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: now),
                                                 to: calendar.startOfDay(for: date)).day else { return nil }
        let relative: ReminderDue.Relative
        switch days {
        case ..<0: relative = .overdue
        case 0: relative = .today
        case 1: relative = .tomorrow
        case 2..<7: relative = .inDays(days)
        default: relative = .later
        }
        return ReminderDue(relative: relative, date: date)
    }
}
