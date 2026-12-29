import CubbiCore
import SwiftUI

enum ReminderPresentation {
    static func label(_ kind: ReminderKind) -> String {
        switch kind {
        case .confirm: CubbiLocalization.text("Confirmar localização")
        case .return: CubbiLocalization.text("Devolver item")
        case .expiry: CubbiLocalization.text("Validade")
        case .warranty: CubbiLocalization.text("Garantia")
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
        if set.isEmpty { return CubbiLocalization.text("Uma vez") }
        if set == Set(0...6) { return CubbiLocalization.text("Todos os dias") }
        if set == Set(1...5) { return CubbiLocalization.text("Dias úteis") }
        if set == Set([0, 6]) { return CubbiLocalization.text("Fins de semana") }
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
        case .overdue: label = CubbiLocalization.text("Atrasado")
        case .today: label = CubbiLocalization.text("Hoje, \(time)")
        case .tomorrow: label = CubbiLocalization.text("Amanhã, \(time)")
        case .inDays(let count): label = CubbiLocalization.text("Em \(count) dias")
        case .later: label = due.date.formatted(.dateTime.day().month().locale(locale))
        }
        return (label, due.urgent)
    }
}
