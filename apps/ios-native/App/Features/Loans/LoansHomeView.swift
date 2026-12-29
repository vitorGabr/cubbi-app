import CubbiCore
import SwiftUI

struct LoansHomeView: View {
    let api: APIClient
    let generation: UInt64
    let repository: NodeRepository
    @Environment(\.scenePhase) private var scenePhase
    @State private var loans: LoanList?
    @State private var lent = true
    @State private var busy = false
    @State private var failed = false
    @State private var choosing = false
    @State private var selected: Node?
    @State private var toDelete: Loan?
    @State private var toReturn: Loan?
    @State private var revision: UInt64 = 0

    var body: some View {
        List {
            Picker("Empréstimos", selection: $lent) {
                Text("Emprestei").tag(true)
                Text("Recebi").tag(false)
            }
            .pickerStyle(.segmented)
            if busy { ProgressView() }
            if failed { Button("Não foi possível carregar. Tentar novamente") { Task { await load() } } }
            if let loans {
                let active = lent ? loans.lent : loans.borrowed
                if active.isEmpty { Text("Nenhum empréstimo").foregroundStyle(.secondary) }
                loanSection("Atrasados", loans: LoanSchedule.group(active, status: .overdue))
                loanSection("Em andamento", loans: LoanSchedule.group(active, status: .out))
                loanSection("Devolvidos", loans: LoanSchedule.group(active, status: .returned))
            }
        }
        .navigationTitle("Empréstimos")
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button { choosing = true } label: { Image(systemName: "plus") }
                    .disabled(busy)
                    .accessibilityLabel("Emprestar item")
            }
        }
        .sheet(isPresented: $choosing) {
            LoanItemPicker(repository: repository) { node in
                choosing = false
                selected = node
            }
        }
        .sheet(item: $selected, onDismiss: { Task { await load() } }) { node in
            NavigationStack { LendItemView(api: api, generation: generation, node: node) }
        }
        .confirmationDialog("Desfazer empréstimo?", isPresented: Binding(get: { toDelete != nil }, set: { if !$0 { toDelete = nil } }), presenting: toDelete) { loan in
            Button("Desfazer", role: .destructive) { Task { await delete(loan) } }
        }
        .confirmationDialog("Marcar como devolvido?", isPresented: Binding(get: { toReturn != nil }, set: { if !$0 { toReturn = nil } }), presenting: toReturn) { loan in
            Button("Marcar devolvido") { Task { await markReturned(loan) } }
        }
        .task { await load() }
        .refreshable { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background { revision &+= 1; loans = nil }
            if phase == .active { Task { await load() } }
        }
    }

    @ViewBuilder
    private func loanSection(_ title: LocalizedStringKey, loans: [Loan]) -> some View {
        if !loans.isEmpty {
            Section(title) {
                ForEach(loans) { loan in
                    VStack(alignment: .leading, spacing: 8) {
                        Text(loan.node.title).font(.headline)
                        Text(loan.node.path.map(\.title).joined(separator: " · "))
                            .font(.caption).foregroundStyle(.secondary)
                        Text(lent ? "Para: \(loan.borrower.name)" : "De: \(loan.lentBy.name)")
                            .font(.subheadline)
                        if let dueOn = loan.dueOn {
                            Text("Devolver até \(loanDate(dueOn))")
                                .font(.caption).foregroundStyle(loan.status == .overdue ? Color.red : Color.secondary)
                        } else {
                            Text("Sem prazo").font(.caption).foregroundStyle(.secondary)
                        }
                        if lent {
                            HStack {
                                if loan.status != .returned {
                                    Button("Devolvido") { toReturn = loan }
                                        .buttonStyle(.borderless)
                                    ShareLink("Lembrar", item: reminderMessage(loan))
                                }
                                Menu {
                                    Button("Desfazer", role: .destructive) { toDelete = loan }
                                } label: {
                                    Image(systemName: "ellipsis.circle")
                                        .accessibilityLabel("Opções de empréstimo")
                                }
                            }
                            .disabled(busy)
                        }
                    }
                    .padding(.vertical, 4)
                }
            }
        }
    }

    private var service: LoansService { LoansService(api: api, generation: generation) }

    private func load() async {
        revision &+= 1
        let ticket = revision
        busy = true
        failed = false
        defer { if revision == ticket { busy = false } }
        do {
            let fresh = try await service.loans()
            guard revision == ticket, !Task.isCancelled, scenePhase != .background else { return }
            loans = fresh
        } catch {
            if revision == ticket { loans = nil; failed = true }
        }
    }

    private func markReturned(_ loan: Loan) async {
        guard !busy else { return }
        busy = true
        do { _ = try await service.returnLoan(loan.id); await load() }
        catch { loans = nil; failed = true; busy = false }
    }

    private func delete(_ loan: Loan) async {
        guard !busy else { return }
        busy = true
        do { try await service.deleteLoan(loan.id); await load() }
        catch { loans = nil; failed = true; busy = false }
    }

    private func reminderMessage(_ loan: Loan) -> String {
        if let due = loan.dueOn {
            return CubbiLocalization.text("Olá, \(loan.borrower.name)! Lembrando o empréstimo de \(loan.node.title), com devolução em \(loanDate(due)).")
        }
        return CubbiLocalization.text("Olá, \(loan.borrower.name)! Lembrando o empréstimo de \(loan.node.title).")
    }
}

private struct LoanItemPicker: View {
    let repository: NodeRepository
    let select: (Node) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var trail: [Node] = []
    @State private var items: [NodeListItem] = []
    @State private var busy = false
    @State private var failed = false

    var body: some View {
        NavigationStack {
            List {
                if busy { ProgressView() }
                if failed { Button("Tentar novamente") { Task { await load() } } }
                if let parent = trail.last {
                    if parent.parentId != nil {
                        Button("Emprestar \(parent.title)") { select(parent) }
                    }
                    Button("Voltar") { Task { _ = trail.popLast(); await load() } }
                }
                ForEach(items) { item in
                    HStack {
                        Button(item.title) { Task { trail.append(item.node); await load() } }.buttonStyle(.plain)
                        Spacer()
                        if item.parentId != nil {
                            Button { select(item.node) } label: { Image(systemName: "checkmark.circle") }
                                .buttonStyle(.borderless)
                                .accessibilityLabel("Selecionar \(item.title)")
                        }
                    }
                }
            }
            .disabled(busy)
            .navigationTitle("Escolher item")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } } }
            .task { await load() }
        }
    }
    private func load() async {
        guard !busy else { return }
        busy = true
        failed = false
        defer { busy = false }
        do {
            if let parent = trail.last { items = try await repository.refreshChildren(of: parent.id) }
            else { items = try await repository.refreshRoots() }
        } catch { items = []; failed = true }
    }
}

func loanDate(_ value: String) -> String {
    LoanSchedule.parse(value)?.formatted(date: .abbreviated, time: .omitted) ?? value
}
