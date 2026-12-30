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
    @State private var itemDestination: LoanItemDestination?
    @State private var opening = false
    @State private var openFailed = false
    @State private var openTask: Task<Void, Never>?

    var body: some View {
        List {
            Picker("Empréstimos", selection: $lent) {
                Text(loans.map { SharingLoansText.text("loans.lentCount", ["count": String($0.lent.filter { $0.status != .returned }.count)]) } ?? CubbiLocalization.text("Emprestei")).tag(true)
                Text(loans.map { SharingLoansText.text("loans.borrowedCount", ["count": String($0.borrowed.filter { $0.status != .returned }.count)]) } ?? CubbiLocalization.text("Recebi")).tag(false)
            }
            .pickerStyle(.segmented)
            if busy || opening { ProgressView() }
            if openFailed { Text(SharingLoansText.text("loans.openFailed")).foregroundStyle(.secondary) }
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
        .safeAreaInset(edge: .bottom) {
            CubbiPrimaryButton(title: SharingLoansText.text("loans.lend"), systemImage: "plus") {
                choosing = true
            }
            .disabled(busy || opening)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(.regularMaterial)
        }
        .navigationDestination(isPresented: Binding(
            get: { itemDestination != nil },
            set: { if !$0 { itemDestination = nil } }
        )) {
            if let itemDestination {
                switch itemDestination {
                case let .personal(nodeID, _):
                    NodeDetailView(id: nodeID, repository: repository)
                case let .shared(shareID, nodeID):
                    SharedNodeView(service: SharingService(api: api, generation: generation), shareID: shareID, nodeID: nodeID)
                }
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
            if phase == .background {
                revision &+= 1
                loans = nil
                openTask?.cancel()
                openTask = nil
                opening = false
                itemDestination = nil
            }
            if phase == .active { Task { await load() } }
        }
    }

    @ViewBuilder
    private func loanSection(_ title: LocalizedStringKey, loans: [Loan]) -> some View {
        if !loans.isEmpty {
            Section(title) {
                ForEach(loans) { loan in
                    VStack(alignment: .leading, spacing: 8) {
                        Button {
                            openTask?.cancel()
                            openTask = Task { await open(loan) }
                        } label: {
                            HStack {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(loan.node.title).font(.headline).foregroundStyle(CubbiColors.foreground)
                                    Text(loan.node.path.map(\.title).joined(separator: " · "))
                                        .font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.right").foregroundStyle(.secondary)
                            }
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityHint(SharingLoansText.text("loans.openItem"))
                        .disabled(busy || opening)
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
                                    Button(SharingLoansText.text("loans.openItem")) {
                                        openTask?.cancel()
                                        openTask = Task { await open(loan) }
                                    }
                                    Button("Desfazer", role: .destructive) { toDelete = loan }
                                } label: {
                                    Image(systemName: "ellipsis.circle")
                                        .accessibilityLabel("Opções de empréstimo")
                                }
                            }
                            .disabled(busy || opening)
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

    private func open(_ loan: Loan) async {
        guard !opening, !busy else { return }
        opening = true
        openFailed = false
        defer { opening = false }
        do {
            let target = try await service.navigationTarget(loanID: loan.id)
            try Task.checkCancellation()
            if case let .personal(nodeID, rootID) = target {
                // Personal repository is reached only after an online ownership proof, and revalidates before writing.
                let verified = try await repository.refreshDetails(for: nodeID)
                guard verified.node.id == nodeID,
                      verified.path.first?.id == rootID else { throw SharingLoanError.forbidden }
            }
            guard !Task.isCancelled, scenePhase != .background else { return }
            itemDestination = target
        } catch {
            if !Task.isCancelled { openFailed = true }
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
    @Environment(\.scenePhase) private var scenePhase
    @State private var search = ""
    @State private var items: [NodeListItem] = []
    @State private var nextOffset: Int?
    @State private var busy = false
    @State private var selecting = false
    @State private var failed = false
    @State private var selectFailed = false
    @State private var local = false
    @State private var revision: UInt64 = 0
    @State private var selectionTask: Task<Void, Never>?

    private var term: String { search.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            List {
                if busy || selecting { ProgressView() }
                if local { Text(SharingLoansText.text("picker.local")).font(.caption).foregroundStyle(.secondary) }
                if failed { Button(SharingLoansText.text("picker.retry")) { Task { await load() } } }
                if selectFailed { Text(SharingLoansText.text("picker.selectFailed")).foregroundStyle(.secondary) }
                Section(term.isEmpty ? SharingLoansText.text("picker.recent") : SharingLoansText.text("picker.search")) {
                    if !busy && items.isEmpty {
                        Text(SharingLoansText.text("picker.none")).foregroundStyle(.secondary)
                    }
                    ForEach(items) { item in
                        Button {
                            selectionTask?.cancel()
                            selectionTask = Task { await choose(item) }
                        } label: {
                            HStack(spacing: 12) {
                                Cubbi3DIcon(name: item.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 36)
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(item.title).font(.headline).foregroundStyle(CubbiColors.foreground)
                                    Text(item.ancestors.map(\.title).joined(separator: " · ")).font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.right").foregroundStyle(.secondary)
                            }
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .disabled(selecting)
                    }
                    if let offset = nextOffset, !term.isEmpty {
                        Button(SharingLoansText.text("picker.more")) { Task { await more(offset: offset) } }
                            .disabled(busy || selecting)
                    }
                }
            }
            .searchable(text: $search, prompt: Text(SharingLoansText.text("picker.search")))
            .navigationTitle(SharingLoansText.text("picker.title"))
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button(SharingLoansText.text("close")) { dismiss() } } }
            .task(id: term) { await load() }
            .refreshable { await load() }
            .onDisappear { selectionTask?.cancel() }
            .onChange(of: scenePhase) { phase in
                if phase == .background {
                    revision &+= 1
                    selectionTask?.cancel()
                    items = []
                    busy = false
                    selecting = false
                }
                if phase == .active { Task { await load() } }
            }
        }
    }

    private func filtered(_ values: [NodeListItem]) -> [NodeListItem] {
        var seen = Set<String>()
        return values.filter { $0.parentId != nil && seen.insert($0.id).inserted }
    }

    private func load() async {
        revision &+= 1
        let ticket = revision
        let query = term
        busy = true
        failed = false
        local = false
        items = []
        nextOffset = nil
        defer { if revision == ticket { busy = false } }
        do {
            let cached: [NodeListItem]
            if query.isEmpty { cached = (try? await repository.localRecent(limit: 20)) ?? [] }
            else { cached = (try? await repository.localSearch(query, limit: 50, offset: 0))?.data ?? [] }
            guard revision == ticket, !Task.isCancelled, scenePhase != .background else { return }
            items = filtered(cached)
            local = !items.isEmpty
            if !query.isEmpty { try await Task.sleep(for: .milliseconds(300)) }
            let fresh: [NodeListItem]
            var next: Int?
            if query.isEmpty {
                fresh = try await repository.refreshRecent(limit: 20)
            } else {
                let page = try await repository.remoteSearchPage(query, limit: 50, offset: 0)
                fresh = page.result.data
                next = page.nextOffset
            }
            guard revision == ticket, !Task.isCancelled, scenePhase != .background else { return }
            items = filtered(fresh)
            nextOffset = next
            local = false
        } catch {
            guard revision == ticket, !Task.isCancelled else { return }
            failed = true
        }
    }

    private func more(offset: Int) async {
        guard !busy, !selecting, !term.isEmpty else { return }
        let ticket = revision
        let query = term
        busy = true
        defer { if ticket == revision { busy = false } }
        do {
            let page = try await repository.remoteSearchPage(query, limit: 50, offset: offset)
            guard ticket == revision, !Task.isCancelled, scenePhase != .background else { return }
            items = filtered(items + page.result.data)
            nextOffset = page.nextOffset
        } catch {
            if ticket == revision, !Task.isCancelled { failed = true }
        }
    }

    private func choose(_ item: NodeListItem) async {
        guard !selecting else { return }
        selecting = true
        selectFailed = false
        defer { selecting = false }
        do {
            let verified = try await repository.refreshDetails(for: item.id)
            guard verified.node.id == item.id, verified.node.parentId != nil,
                  !Task.isCancelled, scenePhase != .background else { return }
            select(verified.node)
        } catch {
            if !Task.isCancelled { selectFailed = true }
        }
    }
}

func loanDate(_ value: String) -> String {
    LoanSchedule.parse(value)?.formatted(date: .abbreviated, time: .omitted) ?? value
}
