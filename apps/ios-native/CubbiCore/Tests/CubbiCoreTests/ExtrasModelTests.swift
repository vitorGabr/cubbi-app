import Foundation
import XCTest
@testable import CubbiCore

final class ExtrasModelTests: XCTestCase {
    func testPropertyTaggedValuesRoundTripAndNulls() throws {
        let values: [PropertyValue] = [
            .quantity(amount: 12, unit: "unidades"),
            .dimensions(width: 40, height: 30, depth: nil, unit: .cm),
            .weight(amount: 1.8, unit: .kg),
            .money(amountCents: 49_990),
            .text("Bosch"),
            .number(-12.5),
            .date("2027-08-20"),
            .boolean(false),
            .condition(.damaged),
            .list(options: ["110 V", "220 V"], selected: "220 V"),
            .list(options: ["Azul"], selected: nil)
        ]
        for value in values {
            let encoded = try JSONEncoder().encode(value)
            let result = try JSONDecoder().decode(PropertyValue.self, from: encoded)
            XCTAssertEqual(result, value)
            let json = try XCTUnwrap(JSONSerialization.jsonObject(with: encoded) as? [String: Any])
            XCTAssertEqual(json["type"] as? String, value.type.rawValue)
            if value.type == .dimensions { XCTAssertTrue(json["depth"] is NSNull) }
        }
        let list = try JSONEncoder().encode(PropertyValue.list(options: ["Azul"], selected: nil))
        let json = try XCTUnwrap(JSONSerialization.jsonObject(with: list) as? [String: Any])
        XCTAssertTrue(json["selected"] is NSNull)
    }

    func testPropertyValidationCustomTypeAndSingleStandardKind() throws {
        let brand = PropertyDraft(kind: .brand, value: .text("  Bosch  "))
        XCTAssertEqual(try brand.validated().value, .text("Bosch"))
        let custom = PropertyDraft(kind: .custom, label: "  Voltagem ", value: .list(options: ["110 V", "220 V"], selected: "220 V"))
        XCTAssertEqual(try custom.validated().label, "Voltagem")
        XCTAssertFalse(PropertyDraft.availableKinds(existing: [brand, custom]).contains(.brand))
        XCTAssertTrue(PropertyDraft.availableKinds(existing: [brand, custom]).contains(.custom))
        XCTAssertThrowsError(try PropertyDraft(kind: .custom, value: .text("Test")).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .brand, value: .number(1)).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .dimensions, value: .dimensions(width: nil, height: nil, depth: nil, unit: .cm)).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .quantity, value: .quantity(amount: -1, unit: "unidades")).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .price, value: .money(amountCents: 0)).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .custom, label: "Lista", value: .list(options: ["A"], selected: "B")).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .custom, label: "Lista", value: .list(options: ["A", "A"], selected: nil)).validated())
        XCTAssertThrowsError(try PropertyDraft(kind: .custom, label: "Número", value: .number(.infinity)).validated())
        XCTAssertEqual(try PropertyDraft(kind: .quantity, value: .quantity(amount: 0, unit: "unidades")).validated().value,
                       .quantity(amount: 0, unit: "unidades"))
    }

    func testPropertyLayoutKeepsCatalogOrderAndGroupsAboveSix() {
        let small: [PropertyKind] = [.brand, .quantity]
        XCTAssertEqual(PropertyLayout.sections(kinds: small).map(\.indices), [[1, 0]])
        let kinds: [PropertyKind] = [.quantity, .brand, .color, .weight, .dimensions, .price, .custom]
        let sections = PropertyLayout.sections(kinds: kinds)
        XCTAssertEqual(sections.map(\.group), [.details, .details, .measures, .purchase, .custom])
        XCTAssertEqual(sections.map(\.columns), [1, 2, 2, 2, 1])
        XCTAssertEqual(sections.map(\.indices), [[0, 1], [2], [4, 3], [5], [6]])
    }

    func testDateOnlyStrictAndWarrantyShortcut() {
        let calendar = InventoryCalendar.gregorian(timeZone: TimeZone(secondsFromGMT: 0)!)
        XCTAssertNil(InventoryCalendar.dateOnly("2026-02-30", calendar: calendar))
        XCTAssertNil(InventoryCalendar.dateOnly("2026-2-01", calendar: calendar))
        XCTAssertNotNil(InventoryCalendar.dateOnly("2028-02-29", calendar: calendar))
        XCTAssertEqual(InventoryCalendar.addingYears(2, to: "2025-08-20", calendar: calendar), "2027-08-20")
    }

    func testReminderPresetsAndRepeatUseCalendarDaysAndStrictFuture() throws {
        let calendar = InventoryCalendar.gregorian(timeZone: try XCTUnwrap(TimeZone(identifier: "America/Sao_Paulo")))
        let monday = try XCTUnwrap(InventoryCalendar.instant("2026-12-28T12:00:00Z"))
        let today = try XCTUnwrap(ReminderSchedule.date(for: .today, now: monday, time: "09:00", calendar: calendar))
        XCTAssertEqual(today, monday)
        let tomorrow = try XCTUnwrap(ReminderSchedule.date(for: .tomorrow, now: monday, time: "09:00", calendar: calendar))
        XCTAssertEqual(InventoryCalendar.isoDate(tomorrow, calendar: calendar), "2026-12-29")
        let repeatMonday = try XCTUnwrap(ReminderSchedule.nextRepeat(now: monday, time: "09:00", weekdays: [1], calendar: calendar))
        XCTAssertEqual(InventoryCalendar.isoDate(repeatMonday, calendar: calendar), "2027-01-04")
        let immediateNext = try XCTUnwrap(ReminderSchedule.nextRepeat(now: monday, time: "09:01", weekdays: [1], calendar: calendar))
        XCTAssertEqual(immediateNext.timeIntervalSince(monday), 60, accuracy: 0.01)
        XCTAssertNil(ReminderSchedule.nextRepeat(now: monday, time: "09:00", weekdays: [], calendar: calendar))
    }

    func testReminderClockValidationAndTimezonePreferences() throws {
        XCTAssertNil(ReminderSchedule.parseClock("9:00"))
        XCTAssertNil(ReminderSchedule.parseClock("24:00"))
        XCTAssertNil(ReminderSchedule.parseClock("09:60"))
        XCTAssertNotNil(ReminderSchedule.parseClock("23:59"))
        let now = try XCTUnwrap(InventoryCalendar.instant("2026-12-28T12:00:00Z"))
        let input = ReminderInput(scheduledAt: "2026-12-29T12:00:00Z", timezone: "America/Sao_Paulo",
                                  kind: .confirm, repeatDays: [3, 0, 2])
        XCTAssertEqual(try input.validated(now: now).repeatDays, [0, 2, 3])
        XCTAssertThrowsError(try ReminderInput(scheduledAt: "2026-12-28T12:00:00Z", timezone: "America/Sao_Paulo",
                                               kind: .confirm, repeatDays: []).validated(now: now))
        XCTAssertThrowsError(try ReminderInput(scheduledAt: "2026-12-29T12:00:00Z", timezone: "bad",
                                               kind: .confirm, repeatDays: []).validated(now: now))
        XCTAssertThrowsError(try ReminderInput(scheduledAt: "2026-12-29T12:00:00Z", timezone: "UTC",
                                               kind: .return, repeatDays: [7]).validated(now: now))
        XCTAssertThrowsError(try UpdateReminderPreferencesInput(reminderTime: "99:99").validated())
        XCTAssertEqual(try UpdateReminderPreferencesInput(reminderTime: "09:30", timezone: "UTC").validated().reminderTime, "09:30")
    }

    func testReminderDueUsesCalendarDayAndDST() throws {
        let calendar = InventoryCalendar.gregorian(timeZone: try XCTUnwrap(TimeZone(identifier: "America/New_York")))
        let now = try XCTUnwrap(InventoryCalendar.instant("2026-03-07T12:00:00Z"))
        let day = try XCTUnwrap(ReminderSchedule.date(for: .tomorrow, now: now, time: "09:00", calendar: calendar))
        XCTAssertEqual(InventoryCalendar.isoDate(day, calendar: calendar), "2026-03-08")
        XCTAssertEqual(ReminderSchedule.clock(day, calendar: calendar), "09:00")
        XCTAssertEqual(ReminderSchedule.due("2026-03-08T13:00:00Z", now: now, calendar: calendar)?.relative, .tomorrow)
        XCTAssertEqual(ReminderSchedule.due("2026-03-06T23:59:00Z", now: now, calendar: calendar)?.relative, .overdue)
    }

    func testInsightsCountsAndScopeShares() {
        let node = Node(id: "node", parentId: nil, title: "Casa", description: nil, metadata: [:],
                        childrenCount: 0, sortKey: "0", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z")
        let row = NodeListItem(node: node, thumbnailUrl: nil, ancestors: [])
        let environment = EnvironmentValue(environment: row, totalCents: 25, pricedItems: 1)
        let overdue = InventoryDeadline(node: row, kind: .expiry, date: "2026-12-27")
        let upcoming = InventoryDeadline(node: row, kind: .warranty, date: "2026-12-28")
        let insight = InventoryInsights(today: "2026-12-28",
                                        value: .init(totalCents: 100, pricedItems: 1, environments: [environment]),
                                        deadlines: [overdue, upcoming], outOfStock: [row], damaged: [])
        XCTAssertTrue(insight.hasInsights)
        XCTAssertEqual(insight.attentionCount, 3)
        XCTAssertEqual(environment.share(of: 100), 0.25)
        XCTAssertEqual(environment.share(of: 0), 0)
        XCTAssertEqual(insight.groupedDeadlines(today: insight.today).overdue, [overdue])
        XCTAssertEqual(insight.groupedDeadlines(today: insight.today).upcoming, [upcoming])
        XCTAssertEqual(overdue.days(from: insight.today), -1)
    }
}
