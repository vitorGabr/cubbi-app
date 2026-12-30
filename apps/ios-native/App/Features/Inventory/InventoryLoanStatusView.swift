import CubbiCore
import SwiftUI

struct InventoryLoanStatusView: View {
    let node: Node
    let onLend: () -> Void
    let onChanged: () -> Void
    @EnvironmentObject private var session: NativeSessionFeatures
    @Environment(\.scenePhase) private var scenePhase
    @State private var loan: Loan?
    @State private var loaded = false
    @State private var loading = false
    @State private var returning = false
    @State private var confirmReturn = false
    @State private var errorMessage: String?
    @State private var revision: UInt64 = 0

    private var service: LoansService { .init(api: session.api, generation: session.generation) }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Empréstimos").font(.title2.weight(.bold))
            if let loan {
                CubbiCard {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 12) {
                            Image(systemName: "person.crop.circle.badge.checkmark")
                                .font(.title2)
                                .foregroundStyle(CubbiColors.primary)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(loan.lentBy.userId == session.accountID ? "Emprestado para \(loan.borrower.name)" : "Emprestado por \(loan.lentBy.name)")
                                    .font(.headline)
                                if let due = loan.dueOn, let date = LoanSchedule.parse(due) {
                                    Text("Devolução: \(date.formatted(date: .abbreviated, time: .omitted))")
                                        .font(.caption)
                                        .foregroundStyle(loan.status == .overdue ? CubbiColors.warning : CubbiColors.secondaryForeground)
                                } else {
                                    Text("Sem prazo").font(.caption)
                                        .foregroundStyle(CubbiColors.secondaryForeground)
                                }
                            }
                        }
                        if loan.lentBy.userId == session.accountID && loan.status != .returned {
                            Button("Marcar devolvido") { confirmReturn = true }
                                .buttonStyle(.bordered)
                                .disabled(returning)
                        }
                    }
                }
            } else if loaded {
                Button(action: onLend) {
                    CubbiCard {
                        HStack {
                            Label("Emprestar item", systemImage: "person")
                                .foregroundStyle(CubbiColors.foreground)
                            Spacer()
                            Image(systemName: "chevron.right")
                        }
                    }
                }
                .buttonStyle(.plain)
            } else if loading {
                CubbiLoadingState()
            }
            if let errorMessage {
                CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
            }
        }
        .task(id: node.id) { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background {
                revision &+= 1
                loan = nil
                loaded = false
                loading = false
            }
            if phase == .active { Task { await load() } }
        }
        .confirmationDialog("Marcar como devolvido?", isPresented: $confirmReturn, titleVisibility: .visible) {
            Button("Marcar devolvido") { Task { await returnLoan() } }
            Button("Cancelar", role: .cancel) {}
        }
    }

    private func load() async {
        guard !loading else { return }
        revision &+= 1
        let ticket = revision
        loading = true
        errorMessage = nil
        defer { if ticket == revision { loading = false } }
        do {
            let active = try await service.activeLoan(nodeId: node.id)
            guard !Task.isCancelled, ticket == revision else { return }
            loan = active
            loaded = true
        } catch {
            guard !Task.isCancelled, ticket == revision else { return }
            loan = nil
            loaded = false
            errorMessage = CubbiLocalization.text("Não foi possível consultar o empréstimo.")
        }
    }

    private func returnLoan() async {
        guard let loan, loan.lentBy.userId == session.accountID, !returning else { return }
        revision &+= 1
        let ticket = revision
        loading = false
        returning = true
        defer { returning = false }
        do {
            _ = try await service.returnLoan(loan.id)
            guard !Task.isCancelled, revision == ticket else { onChanged(); return }
            self.loan = nil
            loaded = true
            onChanged()
            CubbiHaptics.success()
        } catch {
            guard !Task.isCancelled, revision == ticket else { return }
            loaded = false
            self.loan = nil
            errorMessage = CubbiLocalization.text("Não foi possível confirmar a devolução. Consulte o empréstimo novamente.")
        }
    }
}
