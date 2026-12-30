import Foundation

public enum PropertyKind: String, CaseIterable, Codable, Sendable {
    case quantity, dimensions, weight, price, brand, model
    case purchaseDate = "purchase-date"
    case warranty, expiry, color, condition, custom

    public var valueType: PropertyValueType {
        switch self {
        case .quantity: .quantity
        case .dimensions: .dimensions
        case .weight: .weight
        case .price: .money
        case .purchaseDate, .warranty, .expiry: .date
        case .condition: .condition
        case .brand, .model, .color, .custom: .text
        }
    }

    public var group: PropertyGroup {
        switch self {
        case .dimensions, .weight: .measures
        case .price, .purchaseDate, .warranty, .expiry: .purchase
        case .custom: .custom
        default: .details
        }
    }
}

public enum PropertyGroup: String, CaseIterable, Sendable {
    case details, measures, purchase, custom
}

public enum DimensionUnit: String, CaseIterable, Codable, Sendable { case mm, cm, m }
public enum WeightUnit: String, CaseIterable, Codable, Sendable { case g, kg }
public enum ItemCondition: String, CaseIterable, Codable, Sendable { case new, excellent, good, used, damaged }

public enum PropertyValueType: String, CaseIterable, Codable, Sendable {
    case quantity, dimensions, weight, money, text, number, date, boolean, condition, list
    public static var customTypes: [Self] { [.text, .number, .date, .boolean, .list] }
}

public enum PropertyValue: Codable, Equatable, Sendable {
    case quantity(amount: Int64, unit: String)
    case dimensions(width: Double?, height: Double?, depth: Double?, unit: DimensionUnit)
    case weight(amount: Double, unit: WeightUnit)
    case money(amountCents: Int64)
    case text(String)
    case number(Double)
    case date(String)
    case boolean(Bool)
    case condition(ItemCondition)
    case list(options: [String], selected: String?)

    public var type: PropertyValueType {
        switch self {
        case .quantity: .quantity
        case .dimensions: .dimensions
        case .weight: .weight
        case .money: .money
        case .text: .text
        case .number: .number
        case .date: .date
        case .boolean: .boolean
        case .condition: .condition
        case .list: .list
        }
    }

    private enum CodingKeys: String, CodingKey {
        case type, amount, unit, width, height, depth, amountCents, text, number, date, checked, condition, options, selected
    }

    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        switch try container.decode(PropertyValueType.self, forKey: .type) {
        case .quantity:
            self = .quantity(amount: try container.decode(Int64.self, forKey: .amount), unit: try container.decode(String.self, forKey: .unit))
        case .dimensions:
            self = .dimensions(width: try container.decodeIfPresent(Double.self, forKey: .width),
                               height: try container.decodeIfPresent(Double.self, forKey: .height),
                               depth: try container.decodeIfPresent(Double.self, forKey: .depth),
                               unit: try container.decode(DimensionUnit.self, forKey: .unit))
        case .weight:
            self = .weight(amount: try container.decode(Double.self, forKey: .amount), unit: try container.decode(WeightUnit.self, forKey: .unit))
        case .money: self = .money(amountCents: try container.decode(Int64.self, forKey: .amountCents))
        case .text: self = .text(try container.decode(String.self, forKey: .text))
        case .number: self = .number(try container.decode(Double.self, forKey: .number))
        case .date: self = .date(try container.decode(String.self, forKey: .date))
        case .boolean: self = .boolean(try container.decode(Bool.self, forKey: .checked))
        case .condition: self = .condition(try container.decode(ItemCondition.self, forKey: .condition))
        case .list:
            self = .list(options: try container.decode([String].self, forKey: .options),
                         selected: try container.decodeIfPresent(String.self, forKey: .selected))
        }
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(type, forKey: .type)
        switch self {
        case .quantity(let amount, let unit):
            try container.encode(amount, forKey: .amount)
            try container.encode(unit, forKey: .unit)
        case .dimensions(let width, let height, let depth, let unit):
            try container.encode(width, forKey: .width)
            try container.encode(height, forKey: .height)
            try container.encode(depth, forKey: .depth)
            try container.encode(unit, forKey: .unit)
        case .weight(let amount, let unit):
            try container.encode(amount, forKey: .amount)
            try container.encode(unit, forKey: .unit)
        case .money(let amountCents): try container.encode(amountCents, forKey: .amountCents)
        case .text(let text): try container.encode(text, forKey: .text)
        case .number(let number): try container.encode(number, forKey: .number)
        case .date(let date): try container.encode(date, forKey: .date)
        case .boolean(let checked): try container.encode(checked, forKey: .checked)
        case .condition(let condition): try container.encode(condition, forKey: .condition)
        case .list(let options, let selected):
            try container.encode(options, forKey: .options)
            try container.encode(selected, forKey: .selected)
        }
    }

    public static func empty(_ type: PropertyValueType, today: String) -> Self {
        switch type {
        case .quantity: .quantity(amount: 1, unit: "unidades")
        case .dimensions: .dimensions(width: nil, height: nil, depth: nil, unit: .cm)
        case .weight: .weight(amount: 0, unit: .kg)
        case .money: .money(amountCents: 0)
        case .text: .text("")
        case .number: .number(0)
        case .date: .date(today)
        case .boolean: .boolean(true)
        case .condition: .condition(.good)
        case .list: .list(options: [], selected: nil)
        }
    }
}

public struct PropertyDraft: Codable, Equatable, Sendable {
    public let kind: PropertyKind
    public let label: String?
    public let value: PropertyValue

    public init(kind: PropertyKind, label: String? = nil, value: PropertyValue) {
        self.kind = kind
        self.label = label
        self.value = value
    }

    public func validated() throws -> Self {
        let normalizedLabel = label?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        if kind == .custom {
            guard !normalizedLabel.isEmpty, normalizedLabel.utf16.count <= 40,
                  PropertyValueType.customTypes.contains(value.type) else {
                throw InventoryExtraValidationError.invalidPropertyLabelOrType
            }
        } else {
            guard value.type == kind.valueType else { throw InventoryExtraValidationError.invalidPropertyLabelOrType }
        }

        let normalizedValue: PropertyValue
        switch value {
        case .quantity(let amount, let unit):
            guard amount >= 0, !unit.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                throw InventoryExtraValidationError.invalidPropertyValue
            }
            normalizedValue = value
        case .dimensions(let width, let height, let depth, _):
            let sides = [width, height, depth].compactMap { $0 }
            guard !sides.isEmpty, sides.allSatisfy({ $0.isFinite && $0 > 0 }) else {
                throw InventoryExtraValidationError.invalidPropertyValue
            }
            normalizedValue = value
        case .weight(let amount, _):
            guard amount > 0, amount.isFinite else { throw InventoryExtraValidationError.invalidPropertyValue }
            normalizedValue = value
        case .money(let amountCents):
            guard amountCents > 0 else { throw InventoryExtraValidationError.invalidPropertyValue }
            normalizedValue = value
        case .text(let text):
            let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !text.isEmpty, text.utf16.count <= 120 else { throw InventoryExtraValidationError.invalidPropertyValue }
            normalizedValue = .text(text)
        case .number(let number):
            guard number.isFinite else { throw InventoryExtraValidationError.invalidPropertyValue }
            normalizedValue = value
        case .date(let date):
            guard InventoryCalendar.dateOnly(date) != nil else { throw InventoryExtraValidationError.invalidPropertyValue }
            normalizedValue = value
        case .list(let options, let selected):
            let options = options.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
            let selected = selected?.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !options.isEmpty, options.count <= 12, Set(options).count == options.count,
                  options.allSatisfy({ !$0.isEmpty && $0.utf16.count <= 40 }),
                  selected.map(options.contains) ?? true else {
                throw InventoryExtraValidationError.invalidPropertyValue
            }
            normalizedValue = .list(options: options, selected: selected)
        case .boolean, .condition:
            normalizedValue = value
        }
        return Self(kind: kind, label: kind == .custom ? normalizedLabel : nil, value: normalizedValue)
    }

    public static func availableKinds(existing: [Self]) -> [PropertyKind] {
        let used = Set(existing.map(\.kind))
        return PropertyKind.allCases.filter { $0 == .custom || !used.contains($0) }
    }
}

public struct NodeProperty: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let nodeId: String
    public let kind: PropertyKind
    public let label: String?
    public let value: PropertyValue
    public let createdAt: String
    public let updatedAt: String

    public var draft: PropertyDraft { .init(kind: kind, label: label, value: value) }

    public init(id: String, nodeId: String, kind: PropertyKind, label: String?, value: PropertyValue, createdAt: String, updatedAt: String) {
        self.id = id
        self.nodeId = nodeId
        self.kind = kind
        self.label = label
        self.value = value
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }

    public init(json: JSONValue) throws {
        self = try JSONDecoder().decode(Self.self, from: JSONEncoder().encode(json))
    }
}

public struct PropertyInput: Encodable, Equatable, Sendable {
    public let label: String?
    public let value: PropertyValue

    public init(label: String? = nil, value: PropertyValue) {
        self.label = label
        self.value = value
    }
}

public enum InventoryExtraValidationError: Error, Equatable, Sendable {
    case invalidIdentifier
    case invalidPropertyLabelOrType
    case invalidPropertyValue
    case propertyTypeChanged
    case invalidReminderSchedule
    case invalidReminderPreferences
    case invalidResponse
}

public enum InventoryCalendar {
    public static func gregorian(timeZone: TimeZone = .current) -> Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        return calendar
    }

    public static func isoDate(_ date: Date, calendar: Calendar = gregorian()) -> String {
        let parts = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", parts.year ?? 0, parts.month ?? 0, parts.day ?? 0)
    }

    public static func dateOnly(_ value: String, calendar: Calendar = gregorian()) -> Date? {
        let parts = value.split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 3, parts[0].count == 4, parts[1].count == 2, parts[2].count == 2,
              let year = Int(parts[0]), let month = Int(parts[1]), let day = Int(parts[2]), year > 0,
              let date = calendar.date(from: DateComponents(year: year, month: month, day: day)),
              isoDate(date, calendar: calendar) == value else { return nil }
        return date
    }

    public static func instant(_ value: String) -> Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = formatter.date(from: value) { return date }
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: value)
    }

    public static func isoInstant(_ date: Date) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter.string(from: date)
    }

    public static func addingYears(_ years: Int, to date: String, calendar: Calendar = gregorian()) -> String? {
        guard let base = dateOnly(date, calendar: calendar),
              let target = calendar.date(byAdding: .year, value: years, to: base) else { return nil }
        return isoDate(target, calendar: calendar)
    }
}

public struct PropertyLayoutSection: Equatable, Sendable {
    public let group: PropertyGroup
    public let showTitle: Bool
    public let columns: Int
    public let indices: [Int]
}

public enum PropertyLayout {
    public static func sections(kinds: [PropertyKind]) -> [PropertyLayoutSection] {
        let ordered = PropertyKind.allCases.flatMap { kind in kinds.indices.filter { kinds[$0] == kind } }
        guard ordered.count > 6 else {
            return ordered.isEmpty ? [] : [.init(group: .details, showTitle: true, columns: 1, indices: ordered)]
        }
        return PropertyGroup.allCases.flatMap { group -> [PropertyLayoutSection] in
            let members = ordered.filter { kinds[$0].group == group }
            guard !members.isEmpty else { return [] }
            if group != .details {
                return [.init(group: group, showTitle: true, columns: group == .custom ? 1 : 2, indices: members)]
            }
            let compact = members.filter { kinds[$0] == .color || kinds[$0] == .condition }
            let wide = members.filter { !compact.contains($0) }
            return [
                PropertyLayoutSection(group: group, showTitle: true, columns: 1, indices: wide),
                PropertyLayoutSection(group: group, showTitle: wide.isEmpty, columns: 2, indices: compact)
            ].filter { !$0.indices.isEmpty }
        }
    }
}
