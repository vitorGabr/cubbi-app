import CubbiCore
import SwiftUI

enum PropertyPresentation {
    static func label(_ kind: PropertyKind) -> String {
        switch kind {
        case .quantity: CubbiLocalization.text("Quantidade")
        case .dimensions: CubbiLocalization.text("Dimensões")
        case .weight: CubbiLocalization.text("Peso")
        case .price: CubbiLocalization.text("Preço")
        case .brand: CubbiLocalization.text("Marca")
        case .model: CubbiLocalization.text("Modelo")
        case .purchaseDate: CubbiLocalization.text("Data da compra")
        case .warranty: CubbiLocalization.text("Garantia")
        case .expiry: CubbiLocalization.text("Validade")
        case .color: CubbiLocalization.text("Cor")
        case .condition: CubbiLocalization.text("Condição")
        case .custom: CubbiLocalization.text("Personalizado")
        }
    }

    static func label(_ type: PropertyValueType) -> String {
        switch type {
        case .quantity: label(PropertyKind.quantity)
        case .dimensions: label(PropertyKind.dimensions)
        case .weight: label(PropertyKind.weight)
        case .money: label(.price)
        case .text: CubbiLocalization.text("Texto")
        case .number: CubbiLocalization.text("Número")
        case .date: CubbiLocalization.text("Data")
        case .boolean: CubbiLocalization.text("Sim ou não")
        case .condition: label(PropertyKind.condition)
        case .list: CubbiLocalization.text("Lista de opções")
        }
    }

    static func label(_ condition: ItemCondition) -> String {
        switch condition {
        case .new: CubbiLocalization.text("Novo")
        case .excellent: CubbiLocalization.text("Excelente")
        case .good: CubbiLocalization.text("Bom")
        case .used: CubbiLocalization.text("Usado")
        case .damaged: CubbiLocalization.text("Danificado")
        }
    }

    static func group(_ group: PropertyGroup) -> String {
        switch group {
        case .details: CubbiLocalization.text("Detalhes")
        case .measures: CubbiLocalization.text("Medidas")
        case .purchase: CubbiLocalization.text("Compra e prazos")
        case .custom: CubbiLocalization.text("Personalizados")
        }
    }

    static func icon(_ kind: PropertyKind) -> String {
        switch kind {
        case .quantity: "square.on.square"
        case .dimensions: "ruler"
        case .weight: "scalemass"
        case .price: "dollarsign.circle"
        case .brand, .color: "tag"
        case .model: "number"
        case .purchaseDate: "calendar"
        case .warranty: "shield"
        case .expiry: "clock"
        case .condition: "star"
        case .custom: "plus.circle"
        }
    }

    static func label(_ draft: PropertyDraft) -> String {
        draft.kind == .custom ? (draft.label ?? label(PropertyKind.custom)) : label(draft.kind)
    }

    static func quantityUnit(_ unit: String, count: Int64, locale: Locale) -> String {
        let singular = count == 1
        let portuguese: [String: String] = ["unidades": "unidade", "peças": "peça", "caixas": "caixa", "pacotes": "pacote",
                                           "rolos": "rolo", "litros": "litro", "pares": "par", "metros": "metro"]
        let english: [String: (String, String)] = ["unidades": ("unit", "units"), "peças": ("piece", "pieces"),
            "caixas": ("box", "boxes"), "pacotes": ("package", "packages"), "rolos": ("roll", "rolls"),
            "litros": ("liter", "liters"), "pares": ("pair", "pairs"), "metros": ("meter", "meters")]
        let spanish: [String: (String, String)] = ["unidades": ("unidad", "unidades"), "peças": ("pieza", "piezas"),
            "caixas": ("caja", "cajas"), "pacotes": ("paquete", "paquetes"), "rolos": ("rollo", "rollos"),
            "litros": ("litro", "litros"), "pares": ("par", "pares"), "metros": ("metro", "metros")]
        if locale.identifier.hasPrefix("en"), let labels = english[unit] { return singular ? labels.0 : labels.1 }
        if locale.identifier.hasPrefix("es"), let labels = spanish[unit] { return singular ? labels.0 : labels.1 }
        return singular ? (portuguese[unit] ?? unit) : unit
    }

    static func amount(_ value: Double, locale: Locale = .current) -> String {
        value.formatted(.number.precision(.fractionLength(0...3)).locale(locale))
    }

    static func money(_ cents: Int64, locale: Locale = .current) -> String {
        (Decimal(cents) / Decimal(100)).formatted(.currency(code: "BRL").locale(locale))
    }

    static func value(_ draft: PropertyDraft, locale: Locale = .current) -> String {
        switch draft.value {
        case .quantity(let count, let unit): return "\(count.formatted(.number.locale(locale))) \(quantityUnit(unit, count: count, locale: locale))"
        case .dimensions(let width, let height, let depth, let unit):
            return [width, height, depth].map { $0.map { amount($0, locale: locale) } ?? "—" }.joined(separator: " × ") + " " + unit.rawValue
        case .weight(let value, let unit): return "\(amount(value, locale: locale)) \(unit.rawValue)"
        case .money(let cents): return money(cents, locale: locale)
        case .text(let value): return value
        case .number(let value): return amount(value, locale: locale)
        case .date(let value):
            if let date = InventoryCalendar.dateOnly(value) {
                let formatted = date.formatted(.dateTime.day().month().year().locale(locale))
                return draft.kind == .warranty ? CubbiLocalization.text("Até \(formatted)") : formatted
            }
            return value
        case .boolean(let checked): return checked ? CubbiLocalization.text("Sim") : CubbiLocalization.text("Não")
        case .condition(let condition): return label(condition)
        case .list(_, let selected): return selected ?? "—"
        }
    }
}

struct PropertyDisplayRow: View {
    let draft: PropertyDraft
    @Environment(\.locale) private var locale

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: PropertyPresentation.icon(draft.kind))
                .foregroundStyle(CubbiColors.primary)
                .frame(width: 30)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text(PropertyPresentation.label(draft))
                    .font(.caption)
                    .foregroundStyle(CubbiColors.secondaryForeground)
                Text(PropertyPresentation.value(draft, locale: locale))
                    .font(.body.weight(.semibold))
                    .foregroundStyle(CubbiColors.foreground)
            }
            Spacer()
            Image(systemName: "chevron.right")
                .font(.caption)
                .foregroundStyle(CubbiColors.secondaryForeground)
                .accessibilityHidden(true)
        }
        .frame(minHeight: 44)
        .contentShape(Rectangle())
    }
}
