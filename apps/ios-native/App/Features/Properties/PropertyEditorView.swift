import CubbiCore
import SwiftUI

struct PropertyEditorView: View {
    let kind: PropertyKind
    private let initial: PropertyDraft
    let typeLocked: Bool
    let purchaseDate: String?
    let save: (PropertyDraft) async throws -> Void
    let remove: (() async throws -> Void)?
    let finish: () -> Void

    @Environment(\.locale) private var locale
    @State private var fields: PropertyEditorFields
    @State private var pending = false
    @State private var errorMessage: String?
    @State private var confirmRemove = false
    @State private var uncertainSave = false
    @State private var newOption = ""
    @State private var initializedForLocale = false

    init(initial: PropertyDraft, typeLocked: Bool, purchaseDate: String?,
         save: @escaping (PropertyDraft) async throws -> Void, remove: (() async throws -> Void)? = nil,
         finish: @escaping () -> Void) {
        self.kind = initial.kind
        self.initial = initial
        self.typeLocked = typeLocked
        self.purchaseDate = purchaseDate
        self.save = save
        self.remove = remove
        self.finish = finish
        _fields = State(initialValue: PropertyEditorFields(draft: initial))
    }

    var body: some View {
        Form {
            if kind == .custom {
                Section("Nome") {
                    TextField("Nome do detalhe", text: $fields.label)
                        .onChange(of: fields.label) { fields.label = String($0.prefix(40)) }
                    if !typeLocked {
                        Picker("Tipo", selection: $fields.type) {
                            ForEach(PropertyValueType.customTypes, id: \.self) { type in
                                Text(PropertyPresentation.label(type)).tag(type)
                            }
                        }
                        .onChange(of: fields.type) { type in
                            let label = fields.label
                            fields = PropertyEditorFields(draft: PropertyDraft(kind: kind, label: label,
                                                                                value: .empty(type, today: InventoryCalendar.isoDate(.now))), locale: locale)
                        }
                    } else {
                        LabeledContent("Tipo", value: PropertyPresentation.label(fields.type))
                    }
                }
            }
            valueFields
            if let errorMessage {
                Section {
                    Text(errorMessage).font(.footnote).foregroundStyle(CubbiColors.destructive)
                }
            }
            Section {
                CubbiPrimaryButton(title: CubbiLocalization.text("Salvar"), isLoading: pending) {
                    Task { await submit() }
                }
                .disabled(pending || uncertainSave || (try? fields.draft(kind: kind, locale: locale)) == nil)
                if remove != nil {
                    Button("Remover detalhe", role: .destructive) { confirmRemove = true }
                        .disabled(pending)
                }
            }
        }
        .navigationTitle(Text(PropertyPresentation.label(kind)))
        .navigationBarTitleDisplayMode(.inline)
        .disabled(pending)
        .interactiveDismissDisabled(pending)
        .onAppear {
            if !initializedForLocale {
                fields = PropertyEditorFields(draft: initial, locale: locale)
                initializedForLocale = true
            }
        }
        .confirmationDialog("Remover detalhe?", isPresented: $confirmRemove, titleVisibility: .visible) {
            Button("Remover", role: .destructive) { Task { await delete() } }
            Button("Cancelar", role: .cancel) {}
        }
    }

    @ViewBuilder private var valueFields: some View {
        switch fields.type {
        case .quantity:
            Section("Quantidade") {
                HStack {
                    Button {
                        fields.quantity = String(max(0, max(0, Int64(fields.quantity) ?? 0) - 1))
                    } label: { Image(systemName: "minus.circle.fill").font(.title2) }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Diminuir")
                    TextField("0", text: $fields.quantity)
                        .keyboardType(.numberPad)
                        .font(.title.monospacedDigit())
                        .multilineTextAlignment(.center)
                    Button {
                        let current = Int64(fields.quantity) ?? 0
                        if current < Int64.max { fields.quantity = String(max(0, current) + 1) }
                    } label: { Image(systemName: "plus.circle.fill").font(.title2) }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Aumentar")
                        .accessibilityIdentifier("properties.quantity.increase")
                }
                Picker("Unidade", selection: $fields.quantityUnit) {
                    ForEach(quantityUnits, id: \.self) { unit in Text(PropertyPresentation.quantityUnit(unit, count: 2, locale: locale)).tag(unit) }
                }
            }
        case .dimensions:
            Section("Dimensões") {
                decimalField("Largura", binding: $fields.width)
                decimalField("Altura", binding: $fields.height)
                decimalField("Profundidade", binding: $fields.depth)
                Picker("Unidade", selection: $fields.dimensionUnit) {
                    ForEach(DimensionUnit.allCases, id: \.self) { unit in Text(unit.rawValue).tag(unit) }
                }
            }
        case .weight:
            Section("Peso") {
                decimalField("Peso", binding: $fields.numberText)
                Picker("Unidade", selection: $fields.weightUnit) {
                    ForEach(WeightUnit.allCases, id: \.self) { unit in Text(unit.rawValue).tag(unit) }
                }
                .pickerStyle(.segmented)
            }
        case .money:
            Section("Preço") {
                TextField("R$ 0,00", text: $fields.numberText)
                    .keyboardType(.decimalPad)
                    .font(.title.monospacedDigit())
                Text("BRL").font(.caption).foregroundStyle(CubbiColors.secondaryForeground)
            }
        case .text:
            Section("Valor") {
                TextField("Valor", text: $fields.text, axis: .vertical)
                    .lineLimit(2...5)
                    .onChange(of: fields.text) { fields.text = String($0.prefix(120)) }
            }
        case .number:
            Section("Valor") { decimalField("Número", binding: $fields.numberText, signed: true) }
        case .date:
            Section("Data") {
                DatePicker("Data", selection: $fields.date, displayedComponents: .date)
                if kind == .warranty {
                    ForEach([1, 2, 3, 5], id: \.self) { years in
                        Button("\(years) ano(s)") {
                            let origin = purchaseDate ?? InventoryCalendar.isoDate(.now)
                            if let updated = InventoryCalendar.addingYears(years, to: origin),
                               let date = InventoryCalendar.dateOnly(updated) { fields.date = date }
                        }
                    }
                    Text(purchaseDate != nil ? "A partir da compra" : "A partir de hoje")
                        .font(.caption)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
            }
        case .boolean:
            Section("Valor") { Toggle("Sim", isOn: $fields.checked) }
        case .condition:
            Section("Condição") {
                Picker("Condição", selection: $fields.condition) {
                    ForEach(ItemCondition.allCases, id: \.self) { condition in
                        Text(PropertyPresentation.label(condition)).tag(condition)
                    }
                }
                .pickerStyle(.inline)
            }
        case .list:
            Section("Opções") {
                ForEach(fields.options, id: \.self) { option in
                    HStack {
                        Button {
                            fields.selected = option
                        } label: {
                            HStack {
                                Image(systemName: option == fields.selected ? "largecircle.fill.circle" : "circle")
                                Text(option)
                            }
                        }.buttonStyle(.plain)
                        Spacer()
                        Button(role: .destructive) {
                            fields.options.removeAll { $0 == option }
                            if fields.selected == option { fields.selected = fields.options.first }
                        } label: { Image(systemName: "xmark.circle").frame(width: 44, height: 44) }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Remover \(option)")
                    }
                }
                HStack {
                    TextField("Nova opção", text: $newOption)
                        .onChange(of: newOption) { newOption = String($0.prefix(40)) }
                        .submitLabel(.done)
                        .onSubmit(addOption)
                    Button { addOption() } label: { Image(systemName: "plus.circle.fill") }
                        .disabled(!canAddOption)
                        .accessibilityLabel("Adicionar opção")
                }
            }
        }
    }

    private var quantityUnits: [String] {
        let defaults = ["unidades", "peças", "caixas", "pacotes", "rolos", "kg", "litros", "pares", "metros"]
        return defaults.contains(fields.quantityUnit) ? defaults : [fields.quantityUnit] + defaults
    }

    private func decimalField(_ label: LocalizedStringKey, binding: Binding<String>, signed: Bool = false) -> some View {
        TextField(label, text: binding)
            .keyboardType(signed ? .numbersAndPunctuation : .decimalPad)
    }

    private var canAddOption: Bool {
        let option = newOption.trimmingCharacters(in: .whitespacesAndNewlines)
        return !option.isEmpty && fields.options.count < 12 && !fields.options.contains(option)
    }

    private func addOption() {
        guard canAddOption else { return }
        let option = newOption.trimmingCharacters(in: .whitespacesAndNewlines)
        fields.options.append(option)
        if fields.selected == nil { fields.selected = option }
        newOption = ""
        CubbiHaptics.selection()
    }

    private func submit() async {
        guard !pending, !uncertainSave else { return }
        guard let draft = try? fields.draft(kind: kind, locale: locale) else {
            errorMessage = CubbiLocalization.text("Confira os detalhes informados.")
            return
        }
        pending = true
        defer { pending = false }
        errorMessage = nil
        do {
            try await save(draft)
            CubbiHaptics.success()
            finish()
        } catch {
            CubbiHaptics.error()
            if let apiError = error as? APIError, (400..<500).contains(apiError.statusCode), apiError.statusCode != 408 {
                errorMessage = CubbiLocalization.text("O servidor recusou o detalhe. Confira os campos.")
            } else if !typeLocked {
                uncertainSave = true
                errorMessage = CubbiLocalization.text("Não foi possível confirmar a criação. Volte e atualize os detalhes antes de tentar novamente.")
            } else {
                errorMessage = CubbiLocalization.text("Não foi possível atualizar o detalhe. Tente novamente.")
            }
        }
    }

    private func delete() async {
        guard let remove, !pending else { return }
        pending = true
        defer { pending = false }
        do {
            try await remove()
            finish()
        } catch {
            errorMessage = CubbiLocalization.text("Não foi possível remover o detalhe.")
        }
    }
}

private struct PropertyEditorFields {
    var label = ""
    var type: PropertyValueType
    var quantity = "1"
    var quantityUnit = "unidades"
    var width = ""
    var height = ""
    var depth = ""
    var dimensionUnit: DimensionUnit = .cm
    var numberText = ""
    var weightUnit: WeightUnit = .kg
    var text = ""
    var date = Date()
    var checked = true
    var condition: ItemCondition = .good
    var options: [String] = []
    var selected: String?

    init(draft: PropertyDraft, locale: Locale = .current) {
        self.label = draft.label ?? ""
        self.type = draft.value.type
        switch draft.value {
        case .quantity(let amount, let unit): quantity = String(amount); quantityUnit = unit
        case .dimensions(let width, let height, let depth, let unit):
            self.width = width.map { Self.editable($0, locale: locale) } ?? ""
            self.height = height.map { Self.editable($0, locale: locale) } ?? ""
            self.depth = depth.map { Self.editable($0, locale: locale) } ?? ""
            dimensionUnit = unit
        case .weight(let amount, let unit):
            numberText = amount == 0 ? "" : Self.editable(amount, locale: locale); weightUnit = unit
        case .money(let cents):
            numberText = cents == 0 ? "" : (Decimal(cents) / Decimal(100)).formatted(
                .number.grouping(.never).precision(.fractionLength(0...2)).locale(locale)
            )
        case .text(let value): text = value
        case .number(let value): numberText = Self.editable(value, locale: locale)
        case .date(let value): date = InventoryCalendar.dateOnly(value) ?? .now
        case .boolean(let value): checked = value
        case .condition(let value): condition = value
        case .list(let options, let selected): self.options = options; self.selected = selected
        }
    }

    func draft(kind: PropertyKind, locale: Locale) throws -> PropertyDraft {
        let value: PropertyValue
        switch type {
        case .quantity:
            guard let amount = Int64(quantity) else { throw InventoryExtraValidationError.invalidPropertyValue }
            value = .quantity(amount: amount, unit: quantityUnit)
        case .dimensions:
            let sides = try [width, height, depth].map { text -> Double? in
                if text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return nil }
                guard let parsed = Self.decimal(text, locale: locale) else { throw InventoryExtraValidationError.invalidPropertyValue }
                return parsed
            }
            value = .dimensions(width: sides[0], height: sides[1], depth: sides[2], unit: dimensionUnit)
        case .weight:
            guard let amount = Self.decimal(numberText, locale: locale) else { throw InventoryExtraValidationError.invalidPropertyValue }
            value = .weight(amount: amount, unit: weightUnit)
        case .money:
            let normalized = Self.normalized(numberText, locale: locale)
            guard normalized.range(of: #"^[-+]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$"#, options: .regularExpression) != nil,
                  let decimal = Decimal(string: normalized, locale: Locale(identifier: "en_US_POSIX")) else {
                throw InventoryExtraValidationError.invalidPropertyValue
            }
            var cents = decimal * 100
            var rounded = Decimal()
            NSDecimalRound(&rounded, &cents, 0, .plain)
            guard let result = Int64(NSDecimalNumber(decimal: rounded).stringValue) else { throw InventoryExtraValidationError.invalidPropertyValue }
            value = .money(amountCents: result)
        case .text: value = .text(text)
        case .number:
            guard let amount = Self.decimal(numberText, locale: locale) else { throw InventoryExtraValidationError.invalidPropertyValue }
            value = .number(amount)
        case .date: value = .date(InventoryCalendar.isoDate(date))
        case .boolean: value = .boolean(checked)
        case .condition: value = .condition(condition)
        case .list: value = .list(options: options, selected: selected)
        }
        return try PropertyDraft(kind: kind, label: label, value: value).validated()
    }

    private static func editable(_ amount: Double, locale: Locale) -> String {
        amount.formatted(.number.grouping(.never).precision(.fractionLength(0...9)).locale(locale))
    }

    private static func normalized(_ text: String, locale: Locale) -> String {
        let separator = locale.decimalSeparator ?? ","
        let grouping = locale.groupingSeparator ?? (separator == "," ? "." : ",")
        return text.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: grouping, with: "")
            .replacingOccurrences(of: separator, with: ".")
    }

    private static func decimal(_ text: String, locale: Locale) -> Double? {
        let normalized = normalized(text, locale: locale)
        guard let value = Double(normalized), value.isFinite else { return nil }
        return value
    }
}
