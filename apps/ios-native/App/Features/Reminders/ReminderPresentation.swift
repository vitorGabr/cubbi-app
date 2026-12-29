import CubbiCore
import SwiftUI

enum ReminderPresentation {
    static func label(_ kind: ReminderKind) -> String {
        switch kind {
        case .confirm: String(localized: "Confirmar localização")
        case .return: String(localized: "Devolver item")
        case .expiry: String(localized: "Validade")
        case .warranty: String(localized: "Garantia")
        }
    }

    static func icon(_ kind: ReminderKind) -> String {
        switch kind {
        case .confirm: "localizacao"
        case .return: "caixa-aberta"
        case .expiry: "bloco-de-notas"
        case .warranty: "documentos"
        }
    }

    static func repeatLabel(_ days: [Int], calendar: Calendar = .current, locale: Locale = .current) -> String {
        let set = Set(days)
        if set.isEmpty { return String(localized: "Uma vez") }
        if set == Set(0...6) { return String(localized: "Todos os dias") }
        if set == Set(1...5) { return String(localized: "Dias úteis") }
        if set == Set([0, 6]) { return String(localized: "Fins de semana") }
        var calendar = calendar
        calendar.locale = locale
        let ordered = (0...6).map { ($0 + calendar.firstWeekday - 1) % 7 }
        return ordered.filter(set.contains).map { calendar.shortWeekdaySymbols[$0] }.joined(separator: ", ")
    }

    static func date(_ value: String, locale: Locale) -> String {
        guard let date = InventoryCalendar.instant(value) else { return value }
        return date.formatted(.dateTime.day().month().hour().minute().locale(locale))
    }

    static func due(_ value: String, locale: Locale) -> (label: String, urgent: Bool) {
        guard let due = ReminderSchedule.due(value) else { return (value, false) }
        let time = due.date.formatted(.dateTime.hour().minute().locale(locale))
        let label: String
        switch due.relative {
        case .overdue: label = String(localized: "Atrasado")
        case .today: label = String(localized: "Hoje, \(time)")
        case .tomorrow: label = String(localized: "Amanhã, \(time)")
        case .inDays(let count): label = String(localized: "Em \(count) dias")
        case .later: label = due.date.formatted(.dateTime.day().month().locale(locale))
        }
        return (label, due.urgent)
    }
}
