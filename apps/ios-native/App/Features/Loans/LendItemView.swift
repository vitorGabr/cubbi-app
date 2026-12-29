import CubbiCore
import SwiftUI

struct LendItemView: View {
    let api: APIClient
    let generation: UInt64
    let node: Node
    let scopedService: LoansService?

    init(api: APIClient, generation: UInt64, node: Node, scopedService: LoansService? = nil) {
        self.api = api
        self.generation = generation
        self.node = node
        self.scopedService = scopedService
    }

    @Environment(\.dismiss) private var dismiss
    @State private var contacts: [LoanPerson] = []
    @State private var selection = ""
    @State private var customName = ""
    @State private var due = DueChoice.week
    @State private var customDate = Date()
    @State private var remind = true
    @State private var notify = false
    @State private var preferredTime = "09:00"
    @State private var existing: Loan?
    @State private var completed = false
    @State private var reminderFailed = false
    @State private var busy = false
    @State private var verifying = true
    @State private var failed = false

    private enum DueChoice: String, CaseIterable, Hashable {
        case week, month, custom, none
    }
    private var service: LoansService { scopedService ?? LoansService(api: api, generation: generation) }
    private var borrower: (id: String?, name: String)? {
        if selection == "custom" {
            let value = customName.trimmingCharacters(in: .whitespacesAndNewlines)
            return value.isEmpty ? nil : (nil, value)
        }
        guard let value = contacts.first(where: { $0.id == selection }) else { return nil }
        return (value.userId, value.name)
    }

    private var dueOn: String? {
        switch due {
        case .week: return LoanSchedule.dueDate(.week).map { LoanSchedule.dateString($0) }
        case .month: return LoanSchedule.dueDate(.month).map { LoanSchedule.dateString($0) }
        case .custom: return LoanSchedule.dateString(customDate)
        case .none: return nil
        }
    }

    var body: some View {
        Form {
            Section("Item") { Text(node.title).font(.headline) }
            if verifying || busy { ProgressView() }
            if failed {
                Section {
                    Text("Não foi possível confirmar o empréstimo. Confira o estado antes de tentar novamente.")
                        .foregroundStyle(.secondary)
                    Button("Verificar empréstimo") { Task { await verify() } }.disabled(busy)
                }
            }
            if completed {
                Section {
                    Text("Empréstimo registrado.")
                    if reminderFailed { Text("O lembrete não foi criado. Verifique os lembretes do item.").foregroundStyle(.orange) }
                    if notify, let existing {
                        ShareLink("Compartilhar aviso", item: lendMessage(existing))
                    }
                    Button("Concluir") { dismiss() }
                }
            } else if let existing {
                Section {
                    Text("Este item já está emprestado para \(existing.borrower.name).")
                    if let date = existing.dueOn { Text("Devolver até \(loanDate(date))") }
                    Button("Fechar") { dismiss() }
                }
            } else if !verifying && !failed {
                Section("Pessoa") {
                    Picker("Emprestar para", selection: $selection) {
                        Text("Selecionar").tag("")
                        ForEach(contacts) { contact in Text(contact.name).tag(contact.id) }
                        Text("Outra pessoa").tag("custom")
                    }
                    if selection == "custom" {
                        TextField("Nome", text: $customName)
                    }
                }
                Section("Devolução") {
                    Picker("Prazo", selection: $due) {
                        Text("1 semana").tag(DueChoice.week)
                        Text("1 mês").tag(DueChoice.month)
                        Text("Data personalizada").tag(DueChoice.custom)
                        Text("Sem prazo").tag(DueChoice.none)
                    }
                    if due == .custom {
                        DatePicker("Data", selection: $customDate, in: Calendar.current.startOfDay(for: Date())..., displayedComponents: .date)
                    }
                    if let dueOn { Text(loanDate(dueOn)).foregroundStyle(.secondary) }
                }
                Section {
                    if let date = LoanSchedule.upcomingReminder(dueOn: dueOn, at: preferredTime) {
                        Toggle("Lembrar antes da devolução", isOn: $remind)
                        if remind { Text(date.formatted(date: .abbreviated, time: .shortened)).font(.caption) }
                    }
                    Toggle("Compartilhar aviso após salvar", isOn: $notify)
                }
                Button("Registrar empréstimo") { Task { await lend() } }
                    .disabled(busy || borrower == nil || node.parentId == nil)
            }
        }
        .navigationTitle("Emprestar")
        .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() }.disabled(busy) } }
        .interactiveDismissDisabled(busy)
        .task {
            async let people = service.contacts()
            async let time = service.reminderTime()
            await verify()
            if let result = try? await people { contacts = result }
            if let result = try? await time { preferredTime = result }
        }
    }

    private func verify() async {
        guard !busy else { return }
        verifying = true
        defer { verifying = false }
        do {
            existing = try await service.activeLoan(nodeId: node.id)
            failed = false
        } catch { failed = true }
    }

    private func lend() async {
        guard !busy, !verifying, !failed, existing == nil, let borrower else { return }
        busy = true
        defer { busy = false }
        do {
            let fresh = try await service.lend(nodeId: node.id, input: .init(
                borrowerUserId: borrower.id,
                borrowerName: borrower.name,
                dueOn: dueOn
            ))
            existing = fresh
            completed = true
            if remind, let date = LoanSchedule.upcomingReminder(dueOn: fresh.dueOn, at: preferredTime) {
                do { try await service.createReturnReminder(nodeId: node.id, date: date) }
                catch { reminderFailed = true }
            }
        } catch { failed = true }
    }

    private func lendMessage(_ loan: Loan) -> String {
        if let due = loan.dueOn {
            return CubbiLocalization.text("Olá, \(loan.borrower.name)! Emprestei \(loan.node.title) para você até \(loanDate(due)).")
        }
        return CubbiLocalization.text("Olá, \(loan.borrower.name)! Emprestei \(loan.node.title) para você.")
    }
}
