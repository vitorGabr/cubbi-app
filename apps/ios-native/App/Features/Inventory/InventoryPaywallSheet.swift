import SwiftUI

struct InventoryPaywallSheet: View {
    let reason: SubscriptionView.Reason
    @EnvironmentObject private var session: NativeSessionFeatures
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            SubscriptionView(api: session.api, accountID: session.accountID, expectedGeneration: session.generation, reason: reason)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Fechar") { dismiss() }
                    }
                }
        }
    }
}

struct InventoryMediaPaywallHost<Content: View>: View {
    let reason: SubscriptionView.Reason
    let content: (Binding<Bool>) -> Content
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var presented = false

    init(reason: SubscriptionView.Reason, @ViewBuilder content: @escaping (Binding<Bool>) -> Content) {
        self.reason = reason
        self.content = content
    }

    var body: some View {
        content($presented)
            .sheet(isPresented: $presented, onDismiss: { Task { await session.refreshPlan() } }) {
                InventoryPaywallSheet(reason: reason)
            }
    }
}
