import CubbiCore
import SwiftUI

struct NodeRemindersView: View {
    let service: InventoryExtrasService
    let nodeID: String
    let nodeTitle: String
    let onChanged: () -> Void
    @Environment(\.locale) private var locale
    @State private var reminders: [NodeReminder]
    @State private var loading = false
    @State private var pendingCancel = false
    @State private var editor: ReminderTarget?
    @State private var selectedForCancellation: NodeReminder?
    @State private var errorMessage: String?
    @State private var requestID = UUID()
    @State private var accessDenied = false

    init(service: InventoryExtrasService, nodeID: String, nodeTitle: String, initial: [JSONValue] = [],
         onChanged: @escaping () -> Void = {}) {
        self.service = service
        self.nodeID = nodeID
        self.nodeTitle = nodeTitle
        self.onChanged = onChanged
        _reminders = State(initialValue: initial.compactMap { try? NodeReminder(json: $0) }.filter { $0.nodeId == nodeID && $0.status == .active })
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Lembretes").font(.title2.weight(.bold))
                Spacer()
                Button("Adicionar") { editor = .add }
                    .disabled(accessDenied || pendingCancel)
                    .font(.subheadline.weight(.semibold))
                    .accessibilityIdentifier("reminders.add")
            }
            if reminders.isEmpty && loading { CubbiLoadingState() }
            if let errorMessage { CubbiOfflineBanner(message: errorMessage) }
            if reminders.isEmpty && !loading && errorMessage == nil {
                Text("Nenhum lembrete ativo.")
                    .font(.subheadline)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            }
            ForEach(reminders, id: \.id) { reminder in
                CubbiCard {
                    HStack {
                        Button {
                            if !accessDenied && !pendingCancel { editor = .edit(reminder) }
                        } label: {
                            HStack(spacing: 10) {
                                Cubbi3DIcon(name: ReminderPresentation.icon(reminder.kind), size: 36)
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(ReminderPresentation.label(reminder.kind))
                                        .font(.body.weight(.semibold))
                                        .foregroundStyle(CubbiColors.foreground)
                                    Text(ReminderPresentation.date(reminder.triggerAt, locale: locale) + " · " +
                                         ReminderPresentation.repeatLabel(reminder.repeatDays, locale: locale))
                                        .font(.caption)
                                        .foregroundStyle(CubbiColors.secondaryForeground)
                                }
                                Spacer()
                            }
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        Button(role: .destructive) {
                            selectedForCancellation = reminder
                        } label: {
                            Image(systemName: "xmark").frame(width: 44, height: 44)
                        }
                        .buttonStyle(.plain)
                        .disabled(pendingCancel)
                        .accessibilityLabel("Remover lembrete")
                    }
                }
            }
        }
        .task(id: nodeID) { await load() }
        .sheet(item: $editor, onDismiss: { Task { await load() } }) { target in
            ReminderEditorView(service: service, nodeID: nodeID, nodeTitle: nodeTitle,
                               reminder: target.reminder, onDenied: revoke) { saved in
                guard !accessDenied, editor?.id == target.id else { return }
                requestID = UUID()
                loading = false
                reminders.removeAll { $0.id == saved.id }
                if saved.status == .active { reminders.append(saved) }
                sort()
                onChanged()
            }
        }
        .confirmationDialog("Cancelar lembrete?", isPresented: Binding(
            get: { selectedForCancellation != nil },
            set: { if !$0 { selectedForCancellation = nil } }
        ), titleVisibility: .visible, presenting: selectedForCancellation) { reminder in
            Button("Remover", role: .destructive) { Task { await cancel(reminder) } }
            Button("Manter", role: .cancel) {}
        } message: { _ in
            Text("Você não receberá novos avisos deste lembrete.")
        }
    }

    private func load() async {
        guard !pendingCancel else { return }
        let request = UUID()
        requestID = request
        loading = true
        errorMessage = nil
        defer { if requestID == request { loading = false } }
        do {
            let saved = try await service.nodeReminders(nodeID: nodeID)
            guard !Task.isCancelled, requestID == request else { return }
            accessDenied = false
            reminders = saved.filter { $0.status == .active }
            sort()
        } catch {
            guard !Task.isCancelled else { return }
            if isDenied(error) { revoke(); return }
            guard requestID == request else { return }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar os lembretes.")
        }
    }

    private func sort() {
        reminders.sort {
            (InventoryCalendar.instant($0.triggerAt) ?? .distantFuture) < (InventoryCalendar.instant($1.triggerAt) ?? .distantFuture)
        }
    }

    private func cancel(_ reminder: NodeReminder) async {
        guard !pendingCancel, !accessDenied else { return }
        requestID = UUID()
        loading = false
        pendingCancel = true
        defer { pendingCancel = false }
        do {
            try await service.cancelReminder(nodeID: nodeID, reminderID: reminder.id)
            guard !accessDenied else { return }
            reminders.removeAll { $0.id == reminder.id }
            onChanged()
            CubbiHaptics.success()
        } catch {
            if isDenied(error) { revoke() }
            else { errorMessage = CubbiLocalization.text("Não foi possível remover o lembrete.") }
        }
    }

    private func isDenied(_ error: Error) -> Bool {
        if let api = error as? APIError { return [401, 403, 404].contains(api.statusCode) }
        if let repository = error as? NodeRepositoryError { return [.closed, .accountChanged, .accessDenied].contains(repository) }
        return false
    }

    private func revoke() {
        let firstDenial = !accessDenied
        requestID = UUID()
        loading = false
        accessDenied = true
        editor = nil
        selectedForCancellation = nil
        reminders = []
        errorMessage = CubbiLocalization.text("Este item não está mais disponível.")
        if firstDenial { onChanged() }
    }
}

private enum ReminderTarget: Identifiable {
    case add
    case edit(NodeReminder)
    var reminder: NodeReminder? {
        switch self {
        case .add: nil
        case .edit(let reminder): reminder
        }
    }
    var id: String { reminder.map { "edit:" + $0.id } ?? "add" }
}
