import CubbiCore
import SwiftUI

struct ReminderPreferencesView: View {
    let service: InventoryExtrasService
    @Environment(\.dismiss) private var dismiss
    @State private var preferences: ReminderPreferences?
    @State private var time = ReminderSchedule.applyingClock(ReminderSchedule.defaultTime, to: .now) ?? .now
    @State private var loading = false
    @State private var saving = false
    @State private var errorMessage: String?
    @State private var requestID = UUID()

    var body: some View {
        Group {
            if let preferences {
                Form {
                    Section("Horário padrão") {
                        DatePicker("Horário", selection: $time, displayedComponents: .hourAndMinute)
                            .accessibilityIdentifier("reminders.preferences.time")
                    }
                    Section("Fuso horário") {
                        Text(TimeZone.current.identifier)
                        if preferences.timezone != TimeZone.current.identifier {
                            Text("O fuso salvo era \(preferences.timezone). Salve para usar o fuso deste aparelho.")
                                .font(.footnote)
                                .foregroundStyle(CubbiColors.warning)
                        }
                    }
                    if let errorMessage {
                        Section { Text(errorMessage).font(.footnote).foregroundStyle(CubbiColors.destructive) }
                    }
                    Section {
                        CubbiPrimaryButton(title: CubbiLocalization.text("Salvar"), isLoading: saving) {
                            Task { await save() }
                        }
                        .disabled(saving || !hasChanges)
                    }
                }
            } else if let errorMessage {
                CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
            } else {
                CubbiLoadingState()
            }
        }
        .navigationTitle("Preferências de lembretes")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
    }

    private var hasChanges: Bool {
        preferences.map { $0.reminderTime != ReminderSchedule.clock(time) || $0.timezone != TimeZone.current.identifier } ?? false
    }

    private func load() async {
        guard !loading, !saving else { return }
        let ticket = UUID()
        requestID = ticket
        loading = true
        defer { if requestID == ticket { loading = false } }
        errorMessage = nil
        do {
            let saved = try await service.reminderPreferences()
            guard !Task.isCancelled, requestID == ticket else { return }
            preferences = saved
            time = ReminderSchedule.applyingClock(saved.reminderTime, to: .now) ?? .now
        } catch {
            guard !Task.isCancelled, requestID == ticket else { return }
            if ExtrasAccessFailure.isDenied(error) { preferences = nil }
            errorMessage = CubbiLocalization.text("Não foi possível carregar suas preferências.")
        }
    }

    private func save() async {
        guard !saving, hasChanges else { return }
        let ticket = UUID()
        requestID = ticket
        loading = false
        saving = true
        defer { saving = false }
        do {
            let updated = try await service.updateReminderPreferences(.init(reminderTime: ReminderSchedule.clock(time),
                                                                             timezone: TimeZone.current.identifier))
            guard !Task.isCancelled, requestID == ticket else { return }
            preferences = updated
            CubbiHaptics.success()
            dismiss()
        } catch {
            if ExtrasAccessFailure.isDenied(error) { preferences = nil; requestID = UUID() }
            errorMessage = CubbiLocalization.text("Não foi possível salvar suas preferências.")
        }
    }
}

struct UpcomingRemindersView: View {
    let service: InventoryExtrasService
    let onOpenNode: (String) -> Void
    @Environment(\.locale) private var locale
    @Environment(\.scenePhase) private var scenePhase
    @State private var reminders: [NodeReminder]?
    @State private var errorMessage: String?
    @State private var requestID = UUID()
    @State private var accessDenied = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Próximos lembretes").font(.title2.weight(.bold))
            if let reminders {
                if let errorMessage {
                    CubbiOfflineBanner(message: errorMessage)
                }
                if reminders.isEmpty {
                    CubbiCard {
                        HStack(spacing: 12) {
                            Cubbi3DIcon(name: "lembrete", size: 64)
                            VStack(alignment: .leading) {
                                Text("Nada programado").font(.headline)
                                Text("Adicione lembretes aos seus itens.")
                                    .font(.subheadline)
                                    .foregroundStyle(CubbiColors.secondaryForeground)
                            }
                        }
                    }
                } else {
                    ScrollView(.horizontal, showsIndicators: false) {
                        LazyHStack(spacing: 12) {
                            ForEach(reminders, id: \.id) { reminder in
                                Button { onOpenNode(reminder.nodeId) } label: {
                                    CubbiCard {
                                        VStack(alignment: .leading, spacing: 8) {
                                            Cubbi3DIcon(name: ReminderPresentation.icon(reminder.kind), size: 36)
                                            Text(reminder.nodeTitle).font(.headline)
                                                .foregroundStyle(CubbiColors.foreground)
                                            let due = ReminderPresentation.due(reminder.triggerAt, locale: locale)
                                            Text(due.label).font(.subheadline)
                                                .foregroundStyle(due.urgent ? CubbiColors.warning : CubbiColors.secondaryForeground)
                                        }
                                    }
                                    .frame(width: 188, alignment: .leading)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                }
            } else if let errorMessage {
                CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
            } else {
                CubbiLoadingState()
            }
        }
        .task { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background { requestID = UUID(); reminders = nil }
            if phase == .active { Task { await load() } }
        }
    }

    private func load() async {
        let ticket = UUID()
        requestID = ticket
        errorMessage = nil
        if !accessDenied {
            do {
                let cached = try await service.cachedUpcomingReminders()
                guard !Task.isCancelled, requestID == ticket else { return }
                reminders = cached?.filter { $0.status == .active }
            } catch {
                guard !Task.isCancelled, requestID == ticket else { return }
                if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            }
        }
        do {
            let fetched = try await service.upcomingReminders()
            guard !Task.isCancelled, requestID == ticket else { return }
            accessDenied = false
            reminders = fetched.filter { $0.status == .active }
        } catch {
            guard !Task.isCancelled, requestID == ticket else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar os lembretes.")
        }
    }

    private func revoke() {
        requestID = UUID()
        accessDenied = true
        reminders = nil
        errorMessage = CubbiLocalization.text("Os lembretes não estão disponíveis.")
    }
}

enum ExtrasAccessFailure {
    static func isDenied(_ error: Error) -> Bool {
        if let api = error as? APIError {
            return [401, 403, 404].contains(api.statusCode)
        }
        if let repository = error as? NodeRepositoryError {
            return [.closed, .accountChanged, .accessDenied].contains(repository)
        }
        return false
    }
}
