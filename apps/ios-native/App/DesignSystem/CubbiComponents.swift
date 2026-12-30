import SwiftUI

enum CubbiCardStyle {
    case standard, elevated, outlined, filled, accent

    var color: Color {
        switch self {
        case .standard, .elevated, .outlined: CubbiColors.card
        case .filled: CubbiColors.inset
        case .accent: CubbiColors.accent
        }
    }

    var radius: CGFloat {
        switch self {
        case .standard: CubbiSpacing.panelRadius
        case .elevated, .outlined: 18
        case .filled: 16
        case .accent: 20
        }
    }

    var border: Color {
        switch self {
        case .standard, .elevated: CubbiColors.borderSoft
        case .outlined: CubbiColors.border
        case .filled, .accent: .clear
        }
    }

    var shadow: Color {
        if case .elevated = self { return CubbiColors.cardShadow }
        return .clear
    }
}

struct CubbiCard<Content: View>: View {
    private let content: Content
    private let style: CubbiCardStyle
    private let padding: CGFloat

    init(style: CubbiCardStyle = .standard, padding: CGFloat = CubbiSpacing.regular, @ViewBuilder content: () -> Content) {
        self.content = content()
        self.style = style
        self.padding = padding
    }

    var body: some View {
        content
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(style.color, in: RoundedRectangle(cornerRadius: style.radius))
            .overlay {
                RoundedRectangle(cornerRadius: style.radius)
                    .strokeBorder(style.border)
                    .allowsHitTesting(false)
            }
            .shadow(color: style.shadow, radius: 6, x: 0, y: 2)
    }
}

struct CubbiCardPressStyle: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .opacity(configuration.isPressed ? 0.8 : 1)
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.99 : 1)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: configuration.isPressed)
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
                        .tint(CubbiColors.secondaryForeground)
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
            .foregroundStyle(isEnabled ? CubbiColors.primaryForeground : CubbiColors.secondaryForeground)
            .background(
                isEnabled ? (configuration.isPressed ? CubbiColors.primaryStrong : CubbiColors.primary) : CubbiColors.secondary,
                in: RoundedRectangle(cornerRadius: 14)
            )
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.98 : 1)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct CubbiGlassSurface<Content: View>: View {
    private let content: Content
    private let cornerRadius: CGFloat
    private let interactive: Bool
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    init(cornerRadius: CGFloat = CubbiSpacing.sheetRadius, interactive: Bool = false, @ViewBuilder content: () -> Content) {
        self.cornerRadius = cornerRadius
        self.interactive = interactive
        self.content = content()
    }

    var body: some View {
        #if compiler(>=6.2)
        if #available(iOS 26.0, *), !reduceTransparency {
            content
                .padding(CubbiSpacing.regular)
                .glassEffect(
                    .regular.tint(CubbiColors.surfaceUsage.opacity(0.7)).interactive(interactive && !reduceMotion),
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
    let icon3D: String?

    init(
        title: String,
        message: String,
        systemImage: String,
        icon3D: String? = nil,
        actionTitle: String? = nil,
        action: (() -> Void)? = nil
    ) {
        self.title = title
        self.message = message
        self.systemImage = systemImage
        self.icon3D = icon3D
        self.actionTitle = actionTitle
        self.action = action
    }

    var body: some View {
        VStack(spacing: CubbiSpacing.regular) {
            if let icon3D {
                Cubbi3DIcon(name: icon3D, size: 148)
                    .accessibilityHidden(true)
            } else {
                Image(systemName: systemImage)
                    .font(.system(size: 40, weight: .light))
                    .foregroundStyle(CubbiColors.primary)
                    .accessibilityHidden(true)
                    .padding(.bottom, 4)
            }

            Text(title)
                .font(icon3D == nil ? CubbiTypography.heading : CubbiTypography.title)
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
    static var loading: String { CubbiLocalization.table("design.loading", table: "DesignSystem", fallback: "Carregando") }
    static var offline: String { CubbiLocalization.table("design.offline", table: "DesignSystem", fallback: "Sem conexão. Exibindo dados salvos.") }
    static var error: String { CubbiLocalization.table("design.error", table: "DesignSystem", fallback: "Algo deu errado") }
    static var retry: String { CubbiLocalization.table("design.retry", table: "DesignSystem", fallback: "Tentar novamente") }
}
