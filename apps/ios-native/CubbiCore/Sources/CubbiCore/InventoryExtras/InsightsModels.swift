import Foundation

public enum DeadlineKind: String, Codable, Sendable { case expiry, warranty }

public struct EnvironmentValue: Codable, Equatable, Sendable, Identifiable {
    public let environment: NodeListItem
    public let totalCents: Int64
    public let pricedItems: Int
    public var id: String { environment.id }

    public init(environment: NodeListItem, totalCents: Int64, pricedItems: Int) {
        self.environment = environment
        self.totalCents = totalCents
        self.pricedItems = pricedItems
    }

    public func share(of total: Int64) -> Double {
        guard total > 0 else { return 0 }
        return min(1, max(0, Double(totalCents) / Double(total)))
    }
}

public struct InventoryDeadline: Codable, Equatable, Sendable, Identifiable {
    public let node: NodeListItem
    public let kind: DeadlineKind
    public let date: String
    public var id: String { "\(node.id):\(kind.rawValue)" }

    public init(node: NodeListItem, kind: DeadlineKind, date: String) {
        self.node = node
        self.kind = kind
        self.date = date
    }

    public func days(from today: String, calendar: Calendar = InventoryCalendar.gregorian()) -> Int? {
        guard let start = InventoryCalendar.dateOnly(today, calendar: calendar),
              let end = InventoryCalendar.dateOnly(date, calendar: calendar) else { return nil }
        return calendar.dateComponents([.day], from: start, to: end).day
    }
}

public struct InventoryValue: Codable, Equatable, Sendable {
    public let totalCents: Int64
    public let pricedItems: Int
    public let environments: [EnvironmentValue]

    public init(totalCents: Int64, pricedItems: Int, environments: [EnvironmentValue]) {
        self.totalCents = totalCents
        self.pricedItems = pricedItems
        self.environments = environments
    }
}

public struct InventoryInsights: Codable, Equatable, Sendable {
    public let today: String
    public let value: InventoryValue
    public let deadlines: [InventoryDeadline]
    public let outOfStock: [NodeListItem]
    public let damaged: [NodeListItem]

    public init(today: String, value: InventoryValue, deadlines: [InventoryDeadline], outOfStock: [NodeListItem], damaged: [NodeListItem]) {
        self.today = today
        self.value = value
        self.deadlines = deadlines
        self.outOfStock = outOfStock
        self.damaged = damaged
    }

    public var hasInsights: Bool {
        value.pricedItems > 0 || !deadlines.isEmpty || !outOfStock.isEmpty || !damaged.isEmpty
    }

    public var attentionCount: Int { deadlines.count + outOfStock.count + damaged.count }

    public func groupedDeadlines(today: String) -> (overdue: [InventoryDeadline], upcoming: [InventoryDeadline]) {
        (deadlines.filter { $0.date < today }, deadlines.filter { $0.date >= today })
    }
}
