import CubbiCore
import SwiftUI

enum NativeTab: Hashable {
    case home, sharing, settings
}

private enum SettingsDestination: Hashable {
    case subscription, environments, items, insights, reminders, node(String)
}

@MainActor
struct SignedInTabs: View {
    @ObservedObject var features: NativeSessionFeatures
    @ObservedObject var preferences: SettingsPreferencesModel
    @Binding var selectedTab: NativeTab
    let pendingInviteCode: String?
    @Binding var externalNodeID: String?
    let consumeInvite: (String) -> Void
    let signOut: () -> Void
    let accountDeleted: () -> Void
    @State private var showAddItem = false
    @State private var inventoryRefreshRevision = 0
    @State private var settingsPath: [SettingsDestination] = []

    var body: some View {
        TabView(selection: $selectedTab) {
            InventoryHomeView(repository: features.repository, refreshRevision: inventoryRefreshRevision,
                              externalNodeID: externalNodeID, onExternalNodeOpened: { id in
                if externalNodeID == id { externalNodeID = nil }
            })
                .tabItem { Label("Início", systemImage: "house") }.tag(NativeTab.home)
            SharingHomeView(api: features.api, generation: features.generation, userID: features.accountID,
                            repository: features.repository, pendingInviteCode: pendingInviteCode,
                            onPreviewPresented: consumeInvite)
                .tabItem { Label("Compartilhar", systemImage: "person.2") }.tag(NativeTab.sharing)
            settings
                .tabItem { Label("Mais", systemImage: "ellipsis") }.tag(NativeTab.settings)
        }
        .overlay(alignment: .bottomTrailing) {
            Button { showAddItem = true } label: {
                Image(systemName: "plus")
                    .font(.title2.weight(.semibold))
                    .frame(width: 52, height: 52)
            }
            .buttonStyle(.borderedProminent)
            .buttonBorderShape(.capsule)
            .tint(CubbiColors.primary)
            .accessibilityLabel("Adicionar item")
            .accessibilityIdentifier("tabs.addItem")
            .padding(.trailing, 18)
            .padding(.bottom, 68)
        }
        .fullScreenCover(isPresented: $showAddItem, onDismiss: {
            inventoryRefreshRevision += 1
            Task { await features.refreshSummary() }
        }) {
            NodeEditorView(repository: features.repository, kind: .item)
                .environmentObject(features)
        }
        .onChange(of: selectedTab) { value in
            if value == .settings { Task { await features.refreshSummary() } }
        }
    }

    private var plan: SettingsPlanSummary? {
        guard let subscription = features.subscription else { return nil }
        let premium = features.planAccess.isPremium
        let text = SettingsLocalization(language: preferences.resolvedLanguage)
        let items = text.choose("itens", "items", "objetos")
        let unlimited = text.choose("Ilimitado", "Unlimited", "Ilimitado")
        return SettingsPlanSummary(title: premium ? "Cubbi Pro" : "Cubbi Free",
                                   detail: subscription.limits.nodes > 0 ? "\(subscription.usage.nodes)/\(subscription.limits.nodes) \(items)" : "\(subscription.usage.nodes) \(items) · \(unlimited)",
                                   premium: premium)
    }

    private var settings: some View {
        NavigationStack(path: $settingsPath) {
            SettingsHomeView(preferences: preferences, auth: features.auth, accountID: features.accountID,
                             generation: features.generation, environmentCount: features.environmentCount,
                             itemCount: features.itemCount, reminderTime: features.reminderTime, plan: plan,
                             actions: SettingsActions(
                                subscription: { settingsPath.append(.subscription) },
                                environments: { settingsPath.append(.environments) },
                                items: { settingsPath.append(.items) },
                                insights: { settingsPath.append(.insights) },
                                reminders: { settingsPath.append(.reminders) },
                                signOut: signOut, accountDeleted: accountDeleted))
                .navigationDestination(for: SettingsDestination.self) { destination in
                    switch destination {
                    case .subscription:
                        SubscriptionView(api: features.api, accountID: features.accountID, expectedGeneration: features.generation)
                            .onDisappear { Task { await features.refreshPlan() } }
                    case .environments:
                        InventoryCollectionView(repository: features.repository, kind: .environments)
                    case .items:
                        InventoryCollectionView(repository: features.repository, kind: .items)
                    case .insights:
                        InventoryInsightsView(service: features.extras, onOpenNode: { settingsPath.append(.node($0)) })
                    case .reminders:
                        ReminderPreferencesView(service: features.extras)
                    case .node(let id):
                        NodeDetailView(id: id, repository: features.repository)
                    }
                }
        }
    }
}
