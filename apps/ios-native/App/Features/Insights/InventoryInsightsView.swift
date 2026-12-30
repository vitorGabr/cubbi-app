import CubbiCore
import SwiftUI

struct InventoryInsightsView: View {
    let service: InventoryExtrasService
    let onOpenNode: (String) -> Void
    @EnvironmentObject private var session: NativeSessionFeatures
    @Environment(\.locale) private var locale
    @Environment(\.scenePhase) private var scenePhase
    @State private var insights: InventoryInsights?
    @State private var errorMessage: String?
    @State private var requestID = UUID()
    @State private var accessDenied = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                if let errorMessage {
                    CubbiErrorState(message: errorMessage, retry: { Task { await load() } })
                }
                if let insights {
                    if insights.hasInsights {
                        deadlines(insights)
                        valueSection(insights.value)
                        nodeSection(title: CubbiLocalization.text("Sem estoque"), nodes: insights.outOfStock, systemImage: "tray")
                        nodeSection(title: CubbiLocalization.text("Danificados"), nodes: insights.damaged, systemImage: "exclamationmark.triangle")
                    } else {
                        CubbiEmptyState(title: CubbiLocalization.text("Nenhum resumo ainda"),
                                        message: CubbiLocalization.text("Adicione quantidades, valores, condições e datas aos seus itens para acompanhar sua casa."),
                                        systemImage: "chart.bar")
                    }
                } else if errorMessage == nil {
                    CubbiLoadingState()
                }
            }
            .padding(20)
        }
        .navigationTitle("Resumo da casa")
        .background(CubbiColors.background)
        .refreshable { await load() }
        .task { await load() }
        .onChange(of: session.revocationEpoch) { _ in
            revoke()
        }
        .onChange(of: scenePhase) { phase in
            if phase == .background { requestID = UUID(); insights = nil }
            if phase == .active { Task { await load() } }
        }
    }

    @ViewBuilder private func deadlines(_ insights: InventoryInsights) -> some View {
        if !insights.deadlines.isEmpty {
            let today = insights.today
            let groups = insights.groupedDeadlines(today: today)
            VStack(alignment: .leading, spacing: 10) {
                Text("Prazos").font(.title2.weight(.bold))
                deadlineGroup(CubbiLocalization.text("Vencidos"), deadlines: groups.overdue, today: today, overdue: true)
                deadlineGroup(CubbiLocalization.text("Próximos"), deadlines: groups.upcoming, today: today, overdue: false)
            }
        }
    }

    @ViewBuilder private func deadlineGroup(_ title: String, deadlines: [InventoryDeadline], today: String, overdue: Bool) -> some View {
        if !deadlines.isEmpty {
            Text(title)
                .font(.caption.weight(.semibold))
                .foregroundStyle(CubbiColors.secondaryForeground)
            CubbiCard {
                LazyVStack(spacing: 12) {
                    ForEach(deadlines) { deadline in
                        Button { onOpenNode(deadline.node.id) } label: {
                            InsightNodeRow(node: deadline.node, detail: deadlineLabel(deadline, today: today),
                                           color: overdue ? CubbiColors.destructive : CubbiColors.secondaryForeground)
                        }
                        .buttonStyle(.plain)
                        if deadline.id != deadlines.last?.id { Divider() }
                    }
                }
            }
        }
    }

    @ViewBuilder private func valueSection(_ value: InventoryValue) -> some View {
        if value.pricedItems > 0 {
            VStack(alignment: .leading, spacing: 10) {
                Text("Valor do inventário").font(.title2.weight(.bold))
                CubbiCard {
                    VStack(alignment: .leading, spacing: 16) {
                        Text(PropertyPresentation.money(value.totalCents, locale: locale))
                            .font(.largeTitle.weight(.heavy))
                            .foregroundStyle(CubbiColors.foreground)
                        Text("\(value.pricedItems) itens com preço")
                            .font(.subheadline)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                        ForEach(value.environments, id: \.id) { entry in
                            Button {
                                onOpenNode(entry.environment.id)
                            } label: {
                                HStack(spacing: 12) {
                                    Cubbi3DIcon(name: entry.environment.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 40)
                                    VStack(alignment: .leading) {
                                        HStack {
                                            Text(entry.environment.title).font(.subheadline.weight(.semibold))
                                            Spacer()
                                            Text(PropertyPresentation.money(entry.totalCents, locale: locale)).font(.subheadline.weight(.semibold))
                                        }
                                        ProgressView(value: entry.share(of: value.totalCents))
                                            .tint(CubbiColors.primary)
                                            .accessibilityLabel("Participação no valor")
                                    }
                                }
                                .foregroundStyle(CubbiColors.foreground)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder private func nodeSection(title: String, nodes: [NodeListItem], systemImage: String) -> some View {
        if !nodes.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                Label(title, systemImage: systemImage).font(.title2.weight(.bold))
                CubbiCard {
                    LazyVStack(spacing: 10) {
                        ForEach(nodes, id: \.id) { node in
                            Button { onOpenNode(node.id) } label: {
                                InsightNodeRow(node: node, detail: nil, color: CubbiColors.secondaryForeground)
                            }
                            .buttonStyle(.plain)
                            if node.id != nodes.last?.id { Divider() }
                        }
                    }
                }
            }
        }
    }

    private func deadlineLabel(_ deadline: InventoryDeadline, today: String) -> String {
        let kind = deadline.kind == .expiry ? CubbiLocalization.text("Validade") : CubbiLocalization.text("Garantia")
        guard let days = deadline.days(from: today) else { return kind + " · " + deadline.date }
        if days == 0 { return kind + " · " + CubbiLocalization.text("Hoje") }
        if days < 0 { return kind + " · " + CubbiLocalization.text("Há \(-days) dias") }
        return kind + " · " + CubbiLocalization.text("Em \(days) dias")
    }

    private func load() async {
        guard !session.revocationInProgress else { return }
        let ticket = UUID()
        requestID = ticket
        errorMessage = nil
        if !accessDenied {
            do {
                let cached = try await service.cachedInsights()
                guard !Task.isCancelled, requestID == ticket else { return }
                insights = cached
            } catch {
                guard !Task.isCancelled, requestID == ticket else { return }
                if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            }
        }
        do {
            let data = try await service.insights()
            guard !Task.isCancelled, requestID == ticket else { return }
            accessDenied = false
            insights = data
        } catch {
            guard !Task.isCancelled, requestID == ticket else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar o resumo.")
        }
    }

    private func revoke() {
        requestID = UUID()
        accessDenied = true
        insights = nil
        errorMessage = CubbiLocalization.text("O resumo da casa não está disponível.")
    }
}

struct InventoryInsightsSummaryView: View {
    let service: InventoryExtrasService
    let onOpen: () -> Void
    @Environment(\.locale) private var locale
    @Environment(\.scenePhase) private var scenePhase
    @State private var insights: InventoryInsights?
    @State private var requestID = UUID()
    @State private var accessDenied = false

    var body: some View {
        Group {
            if let insights, insights.hasInsights {
                Button(action: onOpen) {
                    CubbiCard {
                        HStack(spacing: 12) {
                            Cubbi3DIcon(name: "resumo-da-casa", size: 48)
                            VStack(alignment: .leading, spacing: 5) {
                                Text("Resumo da casa")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(CubbiColors.primary)
                                if insights.value.pricedItems > 0 {
                                    Text(PropertyPresentation.money(insights.value.totalCents, locale: locale))
                                        .font(.headline)
                                        .foregroundStyle(CubbiColors.foreground)
                                }
                                if insights.attentionCount > 0 {
                                    Text("\(insights.attentionCount) pontos de atenção")
                                        .font(.subheadline.weight(.medium))
                                        .foregroundStyle(CubbiColors.foreground)
                                }
                            }
                            Spacer()
                            Image(systemName: "chevron.right")
                                .foregroundStyle(CubbiColors.secondaryForeground)
                        }
                    }
                }
                .buttonStyle(.plain)
            }
        }
        .task { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background { requestID = UUID(); insights = nil }
            if phase == .active { Task { await load() } }
        }
    }

    private func load() async {
        let ticket = UUID()
        requestID = ticket
        if !accessDenied {
            do {
                let cached = try await service.cachedInsights()
                guard !Task.isCancelled, requestID == ticket else { return }
                insights = cached
            } catch {
                guard !Task.isCancelled, requestID == ticket else { return }
                if ExtrasAccessFailure.isDenied(error) { revoke(); return }
            }
        }
        do {
            let data = try await service.insights()
            guard !Task.isCancelled, requestID == ticket else { return }
            accessDenied = false
            insights = data
        } catch {
            guard !Task.isCancelled, requestID == ticket else { return }
            if ExtrasAccessFailure.isDenied(error) { revoke() }
        }
    }

    private func revoke() {
        requestID = UUID()
        accessDenied = true
        insights = nil
    }
}

private struct InsightNodeRow: View {
    let node: NodeListItem
    let detail: String?
    let color: Color

    var body: some View {
        HStack(spacing: 12) {
            if let thumbnail = node.thumbnailUrl, let url = URL(string: thumbnail) {
                CubbiRemoteImage(url: url, maxPixelSize: 160)
                    .frame(width: 44, height: 44)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .accessibilityHidden(true)
            } else {
                Cubbi3DIcon(name: node.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 44)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(node.title).font(.body.weight(.semibold))
                    .foregroundStyle(CubbiColors.foreground)
                let subtitle = [detail, node.ancestors.map(\.title).joined(separator: " · ")].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
                if !subtitle.isEmpty { Text(subtitle).font(.caption).foregroundStyle(color) }
            }
            Spacer()
            Image(systemName: "chevron.right")
                .font(.caption)
                .foregroundStyle(CubbiColors.secondaryForeground)
        }
        .frame(minHeight: 44)
        .contentShape(Rectangle())
    }
}
