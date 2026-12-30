import SwiftUI

struct CubbiAddItemButton: View {
    let compact: Bool
    let identifier: String
    let action: () -> Void

    init(compact: Bool = false, identifier: String = "tabs.addItem", action: @escaping () -> Void) {
        self.compact = compact
        self.identifier = identifier
        self.action = action
    }

    var body: some View {
        Button {
            CubbiHaptics.selection()
            action()
        } label: {
            HStack(spacing: 8) {
                Image(systemName: "plus.circle.fill")
                    .font(.title2.weight(.semibold))
                    .accessibilityHidden(true)
                if !compact {
                    Text("Adicionar item")
                        .font(CubbiTypography.subheadlineStrong)
                        .lineLimit(2)
                }
            }
            .foregroundStyle(CubbiColors.primary)
            .frame(minWidth: CubbiSpacing.minimumTarget, minHeight: CubbiSpacing.minimumTarget)
            .padding(.horizontal, compact ? 4 : 14)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Adicionar item")
        .accessibilityIdentifier(identifier)
    }
}

#if compiler(>=6.2)
@available(iOS 26.0, *)
struct CubbiNativeAddAccessory: View {
    let action: () -> Void
    @Environment(\.tabViewBottomAccessoryPlacement) private var placement

    var body: some View {
        HStack {
            if placement != .inline { Spacer(minLength: 0) }
            CubbiAddItemButton(compact: placement == .inline, identifier: "inventory.addItem", action: action)
            if placement != .inline { Spacer(minLength: 0) }
        }
    }
}
#endif
