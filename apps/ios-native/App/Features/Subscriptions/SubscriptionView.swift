import CubbiCore
import SwiftUI

@MainActor
final class SubscriptionViewModel: ObservableObject {
    @Published private(set) var subscription: CubbiSubscription?
    @Published private(set) var store: CubbiStoreSnapshot?
    @Published private(set) var loading = false
    @Published private(set) var busy = false
    @Published private(set) var error: String?
    @Published private(set) var storeError: String?
    @Published private(set) var needsSync = false
    @Published private(set) var purchaseVerified = false
    @Published var selectedID: String?

    private let api: APIClient
    private let accountID: String
    private let generation: UInt64
    private let service: SubscriptionService
    private let purchaseService = RevenueCatSession.shared

    init(api: APIClient, accountID: String, expectedGeneration: UInt64) {
        self.api = api
        self.accountID = accountID
        self.generation = expectedGeneration
        self.service = .init(api: api, accountID: accountID, expectedGeneration: expectedGeneration)
    }

    var access: CubbiPlanAccess { .resolve(hasActiveEntitlement: store?.entitlement != nil, server: subscription) }
    var selectedPlan: CubbiStorePlan? { store?.plans.first(where: { $0.id == selectedID }) }
    var canPurchase: Bool { purchaseVerified && subscription?.plan == .free && selectedPlan != nil && !access.isPremium && !loading && !busy && !needsSync }
    var canRestore: Bool { RevenueCatSession.hasAPIKey && !busy && !loading }

    func load() async {
        guard !loading, !busy else { return }
        loading = true
        defer { loading = false }
        error = nil
        storeError = nil
        await refreshPurchaseState()
        await clearIfInvalid()
    }

    func purchase() async {
        guard canPurchase, let id = selectedID else { return }
        busy = true
        defer { busy = false }
        error = nil
        do {
            guard try await purchaseService.purchase(packageID: id, api: api, accountID: accountID, expectedGeneration: generation) else {
                await refreshPurchaseState()
                return
            }
            try await ensureCurrent()
            needsSync = true
            CubbiHaptics.success()
            await settleStoreChange()
        } catch {
            await refreshPurchaseState()
            if !Task.isCancelled {
                self.error = needsSync ? reconciliationMessage : "Não foi possível concluir a operação. Confira as informações da assinatura e tente novamente."
            }
        }
        await clearIfInvalid()
    }

    func restore() async {
        guard canRestore else { return }
        busy = true
        defer { busy = false }
        error = nil
        do {
            try await purchaseService.restore(api: api, accountID: accountID, expectedGeneration: generation)
            try await ensureCurrent()
            needsSync = true
            await settleStoreChange()
        } catch {
            await refreshPurchaseState()
            if !Task.isCancelled {
                self.error = needsSync ? reconciliationMessage : "Não foi possível restaurar as compras. Tente novamente."
            }
        }
        await clearIfInvalid()
    }

    func retrySync() async {
        guard needsSync, !busy, !loading else { return }
        busy = true
        defer { busy = false }
        await settleStoreChange()
        await clearIfInvalid()
    }

    private var reconciliationMessage: String {
        CubbiLocalization.text("Existe uma operação de assinatura ainda não confirmada. Não repita a compra. Confira a App Store, restaure ou sincronize o plano. Se continuar pendente, entre em contato com o suporte.")
    }

    private func settleStoreChange() async {
        error = nil
        do {
            let result = try await purchaseService.reconcile(api: api, accountID: accountID, expectedGeneration: generation)
            try await ensureCurrent()
            subscription = result.subscription
            needsSync = result.stillPending
        } catch {
            needsSync = true
            if !Task.isCancelled { self.error = reconciliationMessage }
        }
        await refreshPurchaseState()
        if needsSync && !Task.isCancelled { self.error = reconciliationMessage }
    }

    private func refreshPurchaseState() async {
        purchaseVerified = false
        let markerWasReadable = await refreshPendingMarker()
        async let backend = service.current()
        async let native = purchaseService.snapshot(api: api, accountID: accountID, expectedGeneration: generation)
        var backendRead = false
        var nativeRead = false
        var observed = true
        do {
            let result = try await backend
            try await ensureCurrent()
            subscription = result
            backendRead = true
        } catch {
            if !Task.isCancelled { self.error = "Não foi possível carregar seu plano. Tente novamente." }
        }
        do {
            let result = try await native
            try await ensureCurrent()
            apply(result)
            storeError = nil
            nativeRead = true
            if result.entitlement != nil && (!backendRead || subscription?.plan != .pro) {
                do {
                    try await purchaseService.observeEntitlementReconciliation(api: api, accountID: accountID, expectedGeneration: generation)
                } catch {
                    observed = false
                }
            }
        } catch {
            if !Task.isCancelled { storeError = "As opções da App Store estão indisponíveis no momento." }
        }
        let markerStillReadable = await refreshPendingMarker()
        if !observed { needsSync = true }
        purchaseVerified = markerWasReadable && markerStillReadable && observed && backendRead && nativeRead
    }

    @discardableResult
    private func refreshPendingMarker() async -> Bool {
        do {
            let pending = try await purchaseService.reconciliationNeeded(api: api, accountID: accountID, expectedGeneration: generation)
            try await ensureCurrent()
            needsSync = pending
            return true
        } catch {
            needsSync = true
            purchaseVerified = false
            return false
        }
    }

    private func apply(_ value: CubbiStoreSnapshot) {
        store = value
        if !value.plans.contains(where: { $0.id == selectedID }) { selectedID = value.plans.first?.id }
    }

    private func ensureCurrent() async throws {
        try Task.checkCancellation()
        try await api.validateSession(accountID: accountID, generation: generation)
    }

    private func clearIfInvalid() async {
        if (try? await api.validateSession(accountID: accountID, generation: generation)) == nil { subscription = nil; store = nil; selectedID = nil; needsSync = false; purchaseVerified = false }
    }
}

struct SubscriptionView: View {
    enum Reason { case items, photos }
    @StateObject private var model: SubscriptionViewModel
    @Environment(\.openURL) private var openURL
    private let reason: Reason

    init(api: APIClient, accountID: String, expectedGeneration: UInt64, reason: Reason = .items) {
        _model = StateObject(wrappedValue: SubscriptionViewModel(api: api, accountID: accountID, expectedGeneration: expectedGeneration))
        self.reason = reason
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if model.loading && model.subscription == nil { ProgressView("Carregando plano…").frame(maxWidth: .infinity) }
                if model.access.isPremium { activePlan } else { paywall }
                if let error = model.error { Text(error).foregroundStyle(CubbiColors.destructive).font(.footnote) }
                if let error = model.storeError, !model.access.isPremium { Text(error).foregroundStyle(CubbiColors.secondaryForeground).font(.footnote) }
                if model.needsSync {
                    Text("Uma assinatura pode estar pendente. Não faça outra compra antes de confirmar.").font(.footnote).foregroundStyle(CubbiColors.secondaryForeground)
                    CubbiPrimaryButton(title: "Sincronizar assinatura", isLoading: model.busy) { Task { await model.retrySync() } }
                }
                Button("Restaurar compra") { Task { await model.restore() } }.buttonStyle(.bordered).frame(maxWidth: .infinity).disabled(!model.canRestore)
                HStack {
                    if let privacy = URL(string: "https://cubbi.site/politica-de-privacidade") { Link("Privacidade", destination: privacy) }
                    Spacer()
                    if let terms = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/") { Link("Termos de uso", destination: terms) }
                }.font(.caption)
            }.padding(20)
        }
        .background(CubbiColors.background)
        .foregroundStyle(CubbiColors.foreground)
        .navigationTitle("Assinatura")
        .navigationBarTitleDisplayMode(.inline)
        .task { await model.load() }
        .refreshable { await model.load() }
        .toolbar { ToolbarItem(placement: .primaryAction) { Button { Task { await model.load() } } label: { Image(systemName: "arrow.clockwise") }.disabled(model.busy || model.loading).accessibilityLabel("Atualizar assinatura") } }
    }

    private var activePlan: some View {
        VStack(alignment: .leading, spacing: 16) {
            Label("PREMIUM ATIVO", systemImage: "checkmark.seal.fill").font(.caption.bold()).foregroundStyle(CubbiColors.primary)
            Text("Seu Cubbi é ilimitado").font(.largeTitle.bold())
            Text("Itens e ambientes ilimitados, com mais fotos em cada item.").foregroundStyle(CubbiColors.secondaryForeground)
            usage
            if let date = expirationDate {
                let renew = model.store?.entitlement?.willRenew ?? model.subscription?.willRenew ?? false
                if renew { Text("Renova em \(date.formatted(date: .abbreviated, time: .omitted))") }
                else { Text("Acesso até \(date.formatted(date: .abbreviated, time: .omitted))") }
            }
            CubbiPrimaryButton(title: "Gerenciar na App Store", systemImage: "arrow.up.right") {
                if let url = model.store?.managementURL, url.scheme == "https" { openURL(url) }
                else if let url = URL(string: "https://apps.apple.com/account/subscriptions") { openURL(url) }
            }
        }
    }

    private var expirationDate: Date? {
        if let value = model.store?.entitlement?.expiresAt { return value }
        guard let raw = model.subscription?.expiresAt else { return nil }
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let value = formatter.date(from: raw) { return value }
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: raw)
    }

    private var paywall: some View {
        VStack(alignment: .leading, spacing: 14) {
            Label("PLANO GRATUITO", systemImage: "sparkles").font(.caption.bold()).foregroundStyle(CubbiColors.primary)
            Text(reason == .photos ? "Até 10 fotos por item" : "Guarde quantos itens quiser").font(.largeTitle.bold())
            Text(reason == .photos ? "No plano gratuito cada item guarda uma foto. Com o Premium são até 10, e você escolhe a capa." : "Com o Premium você cadastra quantos itens quiser.").foregroundStyle(CubbiColors.secondaryForeground)
            usage
            ForEach(["Itens ilimitados", "Ambientes ilimitados", "Várias fotos por item", "Cancele quando quiser"], id: \.self) { benefit in
                Label(benefit, systemImage: "checkmark.circle.fill").foregroundStyle(CubbiColors.primary)
            }
            ForEach(model.store?.plans ?? []) { plan in
                Button { model.selectedID = plan.id; CubbiHaptics.selection() } label: { planRow(plan) }.buttonStyle(.plain).disabled(model.busy)
            }
            if let selected = model.selectedPlan {
                CubbiPrimaryButton(title: selected.trialDays.map { "Começar \($0) dias grátis" } ?? "Assinar por \(selected.priceString)\(selected.period == .annual ? "/ano" : "/mês")", isLoading: model.busy) { Task { await model.purchase() } }
                    .disabled(!model.canPurchase)
                Text(selected.trialDays != nil ? "Sem cobrança até o fim do teste. Depois, cobrança recorrente via App Store." : "Cobrança recorrente via App Store.").font(.caption).foregroundStyle(CubbiColors.secondaryForeground)
            } else if !model.loading { Text("As assinaturas estão indisponíveis no momento. Tente novamente mais tarde.").font(.footnote).foregroundStyle(CubbiColors.secondaryForeground) }
        }
    }

    @ViewBuilder private var usage: some View {
        if let subscription = model.subscription {
            CubbiCard {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Itens cadastrados").font(.subheadline.bold())
                    if subscription.limits.nodes > 0 {
                        ProgressView(value: Double(max(0, min(subscription.usage.nodes, subscription.limits.nodes))), total: Double(subscription.limits.nodes))
                            .tint(CubbiColors.primary)
                        Text("\(subscription.usage.nodes) de \(subscription.limits.nodes) itens").font(.footnote)
                    } else { Text("\(subscription.usage.nodes) itens · ilimitado").font(.footnote) }
                }
            }
        }
    }

    private func planRow(_ plan: CubbiStorePlan) -> some View {
        let selected = model.selectedID == plan.id
        return HStack(alignment: .top, spacing: 12) {
            Image(systemName: selected ? "largecircle.fill.circle" : "circle").foregroundStyle(CubbiColors.primary)
            VStack(alignment: .leading, spacing: 5) {
                Text(plan.period == .annual ? "Plano anual" : "Plano mensal").font(.headline)
                Text("\(plan.priceString)\(plan.period == .annual ? "/ano" : "/mês")").font(.subheadline)
                if let days = plan.trialDays { Text("\(days) dias grátis").font(.caption).foregroundStyle(CubbiColors.primary) }
                if plan.period == .annual, let monthly = model.store?.plans.first(where: { $0.period == .monthly }), let savings = savings(annual: plan, monthly: monthly) {
                    Text("ECONOMIZE \(savings)%").font(.caption2.bold()).foregroundStyle(CubbiColors.primary)
                }
            }
            Spacer()
            if plan.period == .annual && plan.monthlyPriceString != plan.priceString { Text("\(plan.monthlyPriceString)/mês").font(.subheadline.bold()).multilineTextAlignment(.trailing) }
        }.padding(14).background(selected ? CubbiColors.accent : CubbiColors.inset, in: RoundedRectangle(cornerRadius: 16)).accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func savings(annual: CubbiStorePlan, monthly: CubbiStorePlan) -> Int? {
        guard let a = annual.currencyCode, a == monthly.currencyCode, monthly.price > .zero else { return nil }
        let percent = floor(NSDecimalNumber(decimal: (1 - annual.price / (monthly.price * 12)) * 100).doubleValue)
        guard percent.isFinite, (5...100).contains(percent) else { return nil }
        return Int(percent)
    }
}
