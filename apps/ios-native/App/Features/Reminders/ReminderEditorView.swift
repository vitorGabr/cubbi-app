import CubbiCore
import SwiftUI

struct ReminderEditorView: View {
    enum DayChoice: String, CaseIterable {
        case today, tomorrow, in30Days, custom
    }

    let service: InventoryExtrasService
    let nodeID: String
    let nodeTitle: String
    let reminder: NodeReminder?
    let onSaved: (NodeReminder) -> Void
    let onDenied: () -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.locale) private var locale
    @State private var kind: ReminderKind
    @State private var repeatDays: Set<Int>
    @State private var time: Date
    @State private var customDay: Date
    @State private var choice: DayChoice
    @State private var userEditedTime = false
    @State private var applyingPreference = false
    @State private var pending = false
    @State private var errorMessage: String?
    @State private var uncertainCreate = false

    init(service: InventoryExtrasService, nodeID: String, nodeTitle: String,
         reminder: NodeReminder? = nil, onDenied: @escaping () -> Void = {},
         onSaved: @escaping (NodeReminder) -> Void) {
        self.service = service
        self.nodeID = nodeID
        self.nodeTitle = nodeTitle
        self.reminder = reminder
        self.onSaved = onSaved
        self.onDenied = onDenied
        let now = Date()
        let existingDate = reminder.flatMap { InventoryCalendar.instant($0.scheduledAt) }
        _kind = State(initialValue: reminder?.kind ?? .confirm)
        _repeatDays = State(initialValue: Set(reminder?.repeatDays ?? []))
        _time = State(initialValue: existingDate ?? ReminderSchedule.applyingClock(ReminderSchedule.defaultTime, to: now) ?? now)
        _customDay = State(initialValue: max(existingDate ?? now, Calendar.current.startOfDay(for: now)))
        _choice = State(initialValue: reminder == nil ? .tomorrow : .custom)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Text(nodeTitle).font(.headline)
                    DatePicker("Horário", selection: $time, displayedComponents: .hourAndMinute)
                        .onChange(of: time) { _ in
                            if applyingPreference { applyingPreference = false } else { userEditedTime = true }
                        }
                }
                Section("Repetir") {
                    weekdayPicker
                    Text(ReminderPresentation.repeatLabel(Array(repeatDays), locale: locale))
                        .font(.footnote)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Button("Dias úteis") { repeatDays = Set(1...5) }.buttonStyle(.borderless)
                            Spacer()
                            Button("Fim de semana") { repeatDays = [0, 6] }.buttonStyle(.borderless)
                        }
                        HStack {
                            Button("Todos") { repeatDays = Set(0...6) }.buttonStyle(.borderless)
                            Spacer()
                            Button("Limpar") { repeatDays = [] }.buttonStyle(.borderless)
                        }
                    }
                    if !repeatDays.isEmpty, let date = scheduled(now: .now) {
                        Text("Próximo: \(date.formatted(.dateTime.day().month().hour().minute().locale(locale)))")
                            .font(.subheadline.weight(.medium))
                    }
                }
                if repeatDays.isEmpty {
                    Section("Data") {
                        Picker("Quando", selection: $choice) {
                            Text("Hoje").tag(DayChoice.today)
                                .disabled(preset(.today, now: .now).map { $0 <= .now } ?? true)
                            Text("Amanhã").tag(DayChoice.tomorrow)
                            Text("Em 30 dias").tag(DayChoice.in30Days)
                            Text("Personalizar").tag(DayChoice.custom)
                        }
                        .pickerStyle(.inline)
                        if choice == .custom {
                            DatePicker("Data", selection: $customDay, in: Calendar.current.startOfDay(for: Date())..., displayedComponents: .date)
                        }
                    }
                }
                Section("Objetivo") {
                    Picker("Objetivo", selection: $kind) {
                        ForEach(kinds, id: \.self) { kind in
                            Text(ReminderPresentation.label(kind)).tag(kind)
                        }
                    }
                    .pickerStyle(.inline)
                }
                if let trigger = scheduled(now: .now) {
                    Section {
                        LabeledContent("Agendado para", value: trigger.formatted(.dateTime.day().month().hour().minute().locale(locale)))
                        Text(TimeZone.current.identifier)
                            .font(.footnote)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                }
                if let errorMessage {
                    Section { Text(errorMessage).foregroundStyle(CubbiColors.destructive).font(.footnote) }
                }
                Section {
                    CubbiPrimaryButton(title: reminder == nil ? CubbiLocalization.text("Criar lembrete") : CubbiLocalization.text("Salvar"), isLoading: pending) {
                        Task { await submit() }
                    }
                    .disabled(pending || uncertainCreate || scheduled(now: .now) == nil)
                }
            }
            .navigationTitle("Lembrete")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }.disabled(pending)
                }
            }
            .interactiveDismissDisabled(pending)
            .task { await loadPreference() }
        }
    }

    private var kinds: [ReminderKind] {
        reminder?.kind == .warranty ? [.warranty] + ReminderKind.manualKinds : ReminderKind.manualKinds
    }

    private var weekdayPicker: some View {
        let calendar = Calendar.current
        let ordered = (0...6).map { ($0 + calendar.firstWeekday - 1) % 7 }
        return LazyVGrid(columns: [GridItem(.adaptive(minimum: 40), spacing: 8)], spacing: 8) {
            ForEach(ordered, id: \.self) { day in
                Button {
                    if repeatDays.contains(day) { repeatDays.remove(day) } else { repeatDays.insert(day) }
                    CubbiHaptics.selection()
                } label: {
                    Text(calendar.veryShortWeekdaySymbols[day].uppercased(with: locale))
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(repeatDays.contains(day) ? CubbiColors.primary : CubbiColors.inset,
                                    in: RoundedRectangle(cornerRadius: 12))
                        .foregroundStyle(repeatDays.contains(day) ? CubbiColors.primaryForeground : CubbiColors.foreground)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(calendar.weekdaySymbols[day])
                .accessibilityAddTraits(repeatDays.contains(day) ? .isSelected : [])
            }
        }
    }

    private func preset(_ preset: ReminderPreset, now: Date) -> Date? {
        ReminderSchedule.date(for: preset, now: now, time: ReminderSchedule.clock(time))
    }

    private func scheduled(now: Date) -> Date? {
        let clock = ReminderSchedule.clock(time)
        let trigger: Date?
        if !repeatDays.isEmpty {
            trigger = ReminderSchedule.nextRepeat(now: now, time: clock, weekdays: repeatDays)
        } else {
            switch choice {
            case .today: trigger = preset(.today, now: now)
            case .tomorrow: trigger = preset(.tomorrow, now: now)
            case .in30Days: trigger = preset(.in30Days, now: now)
            case .custom: trigger = ReminderSchedule.applyingClock(clock, to: customDay)
            }
        }
        guard let trigger, trigger > now else { return nil }
        return trigger
    }

    private func loadPreference() async {
        guard reminder == nil, let preference = try? await service.reminderPreferences(),
              !Task.isCancelled, !userEditedTime,
              let newTime = ReminderSchedule.applyingClock(preference.reminderTime, to: .now) else { return }
        if newTime != time { applyingPreference = true; time = newTime }
    }

    private func submit() async {
        guard !pending, !uncertainCreate, let trigger = scheduled(now: .now) else { return }
        pending = true
        defer { pending = false }
        errorMessage = nil
        let input = ReminderInput(scheduledAt: InventoryCalendar.isoInstant(trigger), timezone: TimeZone.current.identifier,
                                  kind: kind, repeatDays: repeatDays.sorted())
        do {
            let saved: NodeReminder
            if let reminder {
                saved = try await service.updateReminder(nodeID: nodeID, reminderID: reminder.id, input: input)
            } else {
                saved = try await service.createReminder(nodeID: nodeID, input: input)
            }
            onSaved(saved)
            CubbiHaptics.success()
            dismiss()
        } catch {
            CubbiHaptics.error()
            if let api = error as? APIError, [401, 403, 404].contains(api.statusCode) {
                onDenied()
                dismiss()
            } else if let api = error as? APIError, (400..<500).contains(api.statusCode), api.statusCode != 408 {
                errorMessage = CubbiLocalization.text("O servidor recusou o agendamento. Confira a data e sua conta.")
            } else if reminder == nil {
                uncertainCreate = true
                errorMessage = CubbiLocalization.text("Não foi possível confirmar a criação. Volte e atualize os lembretes antes de tentar novamente.")
            } else {
                errorMessage = CubbiLocalization.text("Não foi possível salvar o lembrete.")
            }
        }
    }
}
