import SwiftUI

struct CubbiCard<Content: View>: View {
    private let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        content
            .padding(CubbiSpacing.regular)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                CubbiColors.card,
                in: RoundedRectangle(cornerRadius: CubbiSpacing.panelRadius)
            )
            .overlay {
                RoundedRectangle(cornerRadius: CubbiSpacing.panelRadius)
                    .strokeBorder(CubbiColors.borderSoft)
                    .allowsHitTesting(false)
            }
    }
}

struct CubbiPrimaryButton: View {
    let title: String
    let systemImage: String?
    let isLoading: Bool
    let action: () -> Void

    init(
        title: String,
        systemImage: String? = nil,
        isLoading: Bool = false,
        action: @escaping () -> Void
    ) {
        self.title = title
        self.systemImage = systemImage
        self.isLoading = isLoading
        self.action = action
    }

    var body: some View {
        Button(action: action) {
            HStack(spacing: CubbiSpacing.compact) {
                if isLoading {
                    ProgressView()
                        .tint(CubbiColors.primaryForeground)
                        .accessibilityHidden(true)
                } else if let systemImage {
                    Image(systemName: systemImage)
                        .accessibilityHidden(true)
                }

                Text(title)
                    .multilineTextAlignment(.center)
            }
            .font(CubbiTypography.bodyStrong)
            .frame(maxWidth: .infinity, minHeight: CubbiSpacing.minimumTarget)
            .padding(.horizontal, 14)
            .padding(.vertical, 6)
        }
        .buttonStyle(CubbiPrimaryButtonStyle())
        .disabled(isLoading)
        .accessibilityValue(isLoading ? CubbiDesignStrings.loading : "")
    }
}

private struct CubbiPrimaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(CubbiColors.primaryForeground)
            .background(
                (configuration.isPressed ? CubbiColors.primaryStrong : CubbiColors.primary)
                    .opacity(isEnabled ? 1 : 0.55),
                in: RoundedRectangle(cornerRadius: 14)
            )
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.98 : 1)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct CubbiGlassSurface<Content: View>: View {
    private let content: Content
    private let cornerRadius: CGFloat

    init(cornerRadius: CGFloat = CubbiSpacing.sheetRadius, @ViewBuilder content: () -> Content) {
        self.cornerRadius = cornerRadius
        self.content = content()
    }

    var body: some View {
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            content
                .padding(CubbiSpacing.regular)
                .glassEffect(
                    .regular.tint(CubbiColors.surfaceUsage.opacity(0.7)).interactive(),
                    in: RoundedRectangle(cornerRadius: cornerRadius)
                )
        } else {
            fallback
        }
        #else
        fallback
        #endif
    }

    private var fallback: some View {
        content
            .padding(CubbiSpacing.regular)
            .background(
                CubbiColors.surfaceUsage,
                in: RoundedRectangle(cornerRadius: cornerRadius)
            )
            .overlay {
                RoundedRectangle(cornerRadius: cornerRadius)
                    .strokeBorder(CubbiColors.borderSoft)
                    .allowsHitTesting(false)
            }
    }
}

struct CubbiEmptyState: View {
    let title: String
    let message: String
    let systemImage: String
    let actionTitle: String?
    let action: (() -> Void)?

    init(
        title: String,
        message: String,
        systemImage: String,
        actionTitle: String? = nil,
        action: (() -> Void)? = nil
    ) {
        self.title = title
        self.message = message
        self.systemImage = systemImage
        self.actionTitle = actionTitle
        self.action = action
    }

    var body: some View {
        VStack(spacing: CubbiSpacing.regular) {
            Image(systemName: systemImage)
                .font(.system(size: 40, weight: .light))
                .foregroundStyle(CubbiColors.primary)
                .accessibilityHidden(true)
                .padding(.bottom, 4)

            Text(title)
                .font(CubbiTypography.heading)
                .foregroundStyle(CubbiColors.foreground)
                .accessibilityAddTraits(.isHeader)

            Text(message)
                .font(CubbiTypography.body)
                .foregroundStyle(CubbiColors.secondaryForeground)

            if let actionTitle, let action {
                CubbiPrimaryButton(title: actionTitle, action: action)
                    .padding(.top, 4)
            }
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(CubbiSpacing.section)
    }
}

struct CubbiErrorState: View {
    let message: String
    let retry: (() -> Void)?

    init(message: String, retry: (() -> Void)? = nil) {
        self.message = message
        self.retry = retry
    }

    var body: some View {
        CubbiEmptyState(
            title: CubbiDesignStrings.error,
            message: message,
            systemImage: "exclamationmark.triangle",
            actionTitle: retry == nil ? nil : CubbiDesignStrings.retry,
            action: retry
        )
    }
}

struct CubbiLoadingState: View {
    let title: String

    init(title: String = CubbiDesignStrings.loading) {
        self.title = title
    }

    var body: some View {
        VStack(spacing: CubbiSpacing.regular) {
            ProgressView()
                .tint(CubbiColors.primary)
                .accessibilityHidden(true)

            Text(title)
                .font(CubbiTypography.body)
                .foregroundStyle(CubbiColors.secondaryForeground)
        }
        .accessibilityElement(children: .combine)
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(CubbiSpacing.section)
    }
}

struct CubbiOfflineBanner: View {
    let message: String

    init(message: String = CubbiDesignStrings.offline) {
        self.message = message
    }

    var body: some View {
        HStack(spacing: CubbiSpacing.compact) {
            Image(systemName: "wifi.slash")
                .accessibilityHidden(true)
            Text(message)
                .font(CubbiTypography.caption)
        }
        .foregroundStyle(CubbiColors.warning)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(CubbiSpacing.regular)
        .background(CubbiColors.warningSoft, in: RoundedRectangle(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }
}

enum CubbiDesignStrings {
    static var loading: String { NSLocalizedString("design.loading", tableName: "DesignSystem", value: "Carregando", comment: "") }
    static var offline: String { NSLocalizedString("design.offline", tableName: "DesignSystem", value: "Sem conexão. Exibindo dados salvos.", comment: "") }
    static var error: String { NSLocalizedString("design.error", tableName: "DesignSystem", value: "Algo deu errado", comment: "") }
    static var retry: String { NSLocalizedString("design.retry", tableName: "DesignSystem", value: "Tentar novamente", comment: "") }
}
