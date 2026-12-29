import AuthenticationServices
import SwiftUI
import UIKit

struct AuthFlowView: View {
    @ObservedObject var model: AuthViewModel

    var body: some View {
        Group {
            switch model.phase {
            case .booting:
                CubbiLoadingState(title: CubbiLocalization.text("Carregando o Cubbi…"))
            case .signedOut:
                switch model.screen {
                case .welcome: WelcomeFlowView(finish: model.finishWelcome)
                case .signIn: SignInView(model: model)
                case .verifyEmail: VerifyEmailView(model: model)
                }
            case .onboarding:
                ProfileNameView(model: model)
            case .unavailable:
                CubbiErrorState(
                    message: model.errorMessage ?? CubbiLocalization.text("Não foi possível acessar sua conta."),
                    retry: { Task { await model.restore() } }
                )
            case .signedIn:
                EmptyView()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(CubbiColors.background.ignoresSafeArea())
    }
}

private struct WelcomeFlowView: View {
    struct Slide {
        let illustration: WelcomeIllustration.Kind
        let title: String.LocalizationValue
        let description: String.LocalizationValue
    }

    let finish: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @AccessibilityFocusState(for: .voiceOver) private var titleFocused: Bool
    @State private var index = 0

    private let slides = [
        Slide(illustration: .places, title: "Tudo tem um lugar", description: "Guarde onde cada coisa fica e encontre quando precisar."),
        Slide(illustration: .photo, title: "Fotografe e pronto", description: "Tire uma foto do item na hora de guardar. Leva menos de 10 segundos."),
        Slide(illustration: .rooms, title: "Organize por ambiente", description: "Quarto, cozinha, garagem… crie os ambientes da sua casa e guarde cada item no lugar certo."),
        Slide(illustration: .search, title: "Encontre em segundos", description: "Digite o nome e o Cubbi mostra o ambiente e o lugar exato.")
    ]

    var body: some View {
        VStack(spacing: 20) {
            HStack {
                Button {
                    changeIndex(index - 1)
                } label: {
                    Image(systemName: "chevron.left")
                        .frame(width: 44, height: 44)
                }
                .opacity(index == 0 ? 0 : 1)
                .disabled(index == 0)
                .accessibilityHidden(index == 0)
                .accessibilityLabel("Voltar")
                Spacer()
                Text("\(index + 1) de \(slides.count)")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(CubbiColors.secondaryForeground)
                    .accessibilityLabel("Etapa \(index + 1) de \(slides.count)")
                Spacer()
                Color.clear.frame(width: 44, height: 44).accessibilityHidden(true)
            }
            ProgressView(value: Double(index + 1), total: Double(slides.count))
                .tint(CubbiColors.primary)
                .accessibilityHidden(true)
            ScrollView {
                VStack(spacing: 25) {
                    WelcomeIllustration(kind: slides[index].illustration)
                        .transition(reduceMotion ? .identity : .opacity)
                        .accessibilityHidden(true)
                    Text(CubbiLocalization.text(slides[index].title))
                        .font(CubbiTypography.display)
                        .foregroundStyle(CubbiColors.foreground)
                        .accessibilityAddTraits(.isHeader)
                        .accessibilityFocused($titleFocused)
                    Text(CubbiLocalization.text(slides[index].description))
                        .font(CubbiTypography.body)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                .id(index)
                .multilineTextAlignment(.center)
                .padding(.top, dynamicTypeSize.isAccessibilitySize ? 8 : 36)
                .frame(maxWidth: .infinity)
            }
            CubbiPrimaryButton(
                title: index == slides.count - 1 ? CubbiLocalization.text("Começar") : CubbiLocalization.text("Próximo")
            ) {
                if index == slides.count - 1 {
                    CubbiHaptics.success()
                    finish()
                } else {
                    changeIndex(index + 1)
                }
            }
            .accessibilityIdentifier("auth.welcome.next")
        }
        .padding(20)
        .accessibilityIdentifier("auth.welcome")
        .task(id: index) {
            await Task.yield()
            titleFocused = true
        }
    }

    private func changeIndex(_ next: Int) {
        guard slides.indices.contains(next) else { return }
        if reduceMotion {
            index = next
        } else {
            withAnimation(.easeInOut(duration: 0.2)) { index = next }
        }
        CubbiHaptics.selection()
    }
}

private struct WelcomeIllustration: View {
    enum Kind { case places, photo, rooms, search }
    let kind: Kind
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        Group {
            if dynamicTypeSize.isAccessibilitySize {
                compactIllustration
            } else {
                switch kind {
            case .places: places
            case .photo: photo
            case .rooms: rooms
            case .search: search
                }
            }
        }
        .frame(maxWidth: 380)
        .frame(maxWidth: .infinity)
    }

    private var compactIllustration: some View {
        let image: (asset: String, fallback: String)
        switch kind {
        case .places: image = ("bibi-oi", "sparkles")
        case .photo: image = ("onboarding-gaveta", "camera")
        case .rooms: image = ("onboarding-quarto", "bed.double")
        case .search: image = ("bibi-achou", "magnifyingglass")
        }
        return CubbiAssetImage(name: image.asset, fallbackSystemImage: image.fallback)
            .frame(maxWidth: 180)
            .frame(height: 132)
    }

    private var places: some View {
        VStack(spacing: 10) {
            ZStack {
                Circle()
                    .fill(CubbiColors.accent)
                    .frame(width: 148, height: 148)
                Circle()
                    .strokeBorder(CubbiColors.primary.opacity(0.15), style: StrokeStyle(lineWidth: 1.5, dash: [5, 6]))
                    .frame(width: 198, height: 198)
                CubbiAssetImage(name: "bibi-oi", fallbackSystemImage: "sparkles")
                    .frame(width: 138, height: 138)
                bubble("chave").offset(x: -91, y: -69)
                bubble("fone-de-ouvido").offset(x: 87, y: -64)
                bubble("livro").offset(x: -89, y: 67)
                bubble("mala-de-viagem").offset(x: 91, y: 65)
            }
            .frame(height: 210)
            exampleLocation(icon: "chave", title: "Chave reserva", detail: "Entrada · gaveta do aparador")
        }
    }

    private var photo: some View {
        VStack(spacing: 10) {
            ZStack(alignment: .bottomTrailing) {
                WelcomeAssetPhoto(name: "onboarding-gaveta", fallback: "tray.full", height: 180)
                    .overlay {
                        RoundedRectangle(cornerRadius: 20)
                            .strokeBorder(CubbiColors.border, lineWidth: 1)
                    }
                Image(systemName: "camera.fill")
                    .font(.title2)
                    .foregroundStyle(CubbiColors.primaryForeground)
                    .frame(width: 56, height: 56)
                    .background(CubbiColors.primary, in: Circle())
                    .padding(10)
            }
            exampleLocation(icon: "fone-de-ouvido", title: "Fone de ouvido", detail: "Quarto · gaveta da mesa")
            Label("Salvo", systemImage: "checkmark.circle.fill")
                .font(.caption.weight(.semibold))
                .foregroundStyle(CubbiColors.primary)
        }
    }

    private var rooms: some View {
        VStack(spacing: 12) {
            HStack(spacing: 12) {
                room(name: "onboarding-quarto", title: "Quarto", icon: "bed.double")
                room(name: "onboarding-cozinha", title: "Cozinha", icon: "fork.knife")
            }
            HStack(spacing: 12) {
                room(name: "onboarding-sala", title: "Sala", icon: "sofa")
                room(name: "onboarding-garagem", title: "Garagem", icon: "car")
            }
        }
    }

    private var search: some View {
        VStack(spacing: 12) {
            HStack {
                Image(systemName: "magnifyingglass")
                Text("fone de ouvido").font(.subheadline.weight(.semibold))
                Spacer()
                Image(systemName: "xmark.circle.fill").opacity(0.6)
            }
            .foregroundStyle(CubbiColors.secondaryForeground)
            .padding(12)
            .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
            ZStack(alignment: .bottomTrailing) {
                WelcomeAssetPhoto(name: "onboarding-quarto", fallback: "bed.double", height: 148)
                CubbiAssetImage(name: "bibi-achou", fallbackSystemImage: "checkmark.circle.fill")
                    .frame(width: 90, height: 90)
                    .padding(4)
            }
            exampleLocation(icon: "fone-de-ouvido", title: "Fone de ouvido", detail: "Quarto · Mesa · Gaveta 2")
        }
    }

    private func bubble(_ name: String) -> some View {
        Cubbi3DIcon(name: name, size: 39)
            .frame(width: 58, height: 58)
            .background(CubbiColors.card, in: Circle())
            .overlay {
                Circle().strokeBorder(CubbiColors.border)
            }
    }

    private func exampleLocation(icon: String, title: String.LocalizationValue, detail: String.LocalizationValue) -> some View {
        CubbiCard {
            HStack(spacing: 10) {
                Cubbi3DIcon(name: icon, size: 39)
                VStack(alignment: .leading, spacing: 3) {
                    Text(CubbiLocalization.text(title)).font(.subheadline.weight(.bold))
                        .foregroundStyle(CubbiColors.foreground)
                    Text(CubbiLocalization.text(detail)).font(.caption.weight(.medium))
                        .foregroundStyle(CubbiColors.primary)
                }
                Spacer()
                Image(systemName: "checkmark.circle.fill")
                    .foregroundStyle(CubbiColors.primary)
            }
        }
    }

    private func room(name: String, title: String.LocalizationValue, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            WelcomeAssetPhoto(name: name, fallback: icon, height: 83)
            Text(CubbiLocalization.text(title)).font(.caption.weight(.semibold))
                .foregroundStyle(CubbiColors.foreground)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(8)
        .background(CubbiColors.card, in: RoundedRectangle(cornerRadius: 16))
        .overlay {
            RoundedRectangle(cornerRadius: 16).strokeBorder(CubbiColors.border)
        }
    }
}

private struct WelcomeAssetPhoto: View {
    let name: String
    let fallback: String
    let height: CGFloat

    var body: some View {
        CubbiAssetImage(name: name, fallbackSystemImage: fallback)
            .frame(maxWidth: .infinity)
            .frame(height: height)
            .background(CubbiColors.inset)
            .clipShape(RoundedRectangle(cornerRadius: 14))
    }
}

private struct SignInView: View {
    @ObservedObject var model: AuthViewModel
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @State private var email = ""

    var body: some View {
        GeometryReader { geometry in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                CubbiBrandMark(size: 64)
                    .accessibilityLabel("Cubbi")
                VStack(alignment: .leading, spacing: 8) {
                    Text("Tudo tem um lugar.")
                        .font(CubbiTypography.display)
                        .accessibilityAddTraits(.isHeader)
                    Text("Guarde onde ficam suas coisas e encontre em segundos.")
                        .font(CubbiTypography.body)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                Spacer(minLength: 26)

                Button {
                    Task { await model.signInWithGoogle() }
                } label: {
                    HStack {
                        CubbiGoogleMark()
                        Text("Continuar com Google")
                    }
                    .font(CubbiTypography.bodyStrong)
                    .foregroundStyle(CubbiColors.foreground)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .background(CubbiColors.card, in: RoundedRectangle(cornerRadius: 13))
                    .overlay { RoundedRectangle(cornerRadius: 13).strokeBorder(CubbiColors.border) }
                }
                .buttonStyle(CubbiCardPressStyle())
                .disabled(model.pending)

                SignInWithAppleButton(.continue, onRequest: model.prepareApple) { result in
                    Task { await model.finishApple(result) }
                }
                .signInWithAppleButtonStyle(colorScheme == .dark ? .white : .black)
                .frame(height: dynamicTypeSize.isAccessibilitySize ? 60 : 52)
                .disabled(model.pending)

                HStack {
                    Rectangle().fill(CubbiColors.border).frame(height: 1)
                    Text("ou").font(.footnote).foregroundStyle(CubbiColors.secondaryForeground)
                    Rectangle().fill(CubbiColors.border).frame(height: 1)
                }

                TextField("Seu e-mail", text: $email)
                    .textContentType(.emailAddress)
                    .keyboardType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .submitLabel(.go)
                    .padding(14)
                    .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
                    .accessibilityLabel("Seu e-mail")
                    .accessibilityIdentifier("auth.email")
                    .onSubmit(send)
                    .disabled(model.pending)

                if let message = model.errorMessage { AuthInlineError(message: message) }

                CubbiPrimaryButton(title: CubbiLocalization.text("Continuar com e-mail"), isLoading: model.pending, action: send)
                    .disabled(model.pending || email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    .accessibilityIdentifier("auth.email.send")

                let legalLayout = dynamicTypeSize.isAccessibilitySize ? AnyLayout(VStackLayout(spacing: 2)) : AnyLayout(HStackLayout(spacing: 12))
                legalLayout {
                    if let privacy = URL(string: "https://cubbi.site/politica-de-privacidade") { Link("Privacidade", destination: privacy).frame(minHeight: 44) }
                    if let terms = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/") { Link("Termos", destination: terms).frame(minHeight: 44) }
                }
                .font(.caption)
                .foregroundStyle(CubbiColors.secondaryForeground)
                .frame(maxWidth: .infinity)
            }
            .padding(20)
                .frame(maxWidth: 500)
                .frame(minHeight: max(0, geometry.size.height))
                .frame(maxWidth: .infinity)
            }
            .scrollDismissesKeyboard(.interactively)
        }
    }

    private func send() {
        Task { await model.requestOTP(email: email) }
    }
}

private struct VerifyEmailView: View {
    @ObservedObject var model: AuthViewModel
    @State private var code = ""
    @Environment(\.openURL) private var openURL
    @FocusState private var focused: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Button {
                    model.leaveVerification()
                } label: {
                    Image(systemName: "chevron.left")
                        .frame(width: 44, height: 44)
                }
                .accessibilityLabel("Voltar")
                .disabled(model.pending)
                Text("Verifique seu e-mail")
                    .font(CubbiTypography.display)
                    .accessibilityAddTraits(.isHeader)
                Text("Enviamos um link para \(model.email). Toque nele para entrar direto no app.")
                    .font(CubbiTypography.body)
                    .foregroundStyle(CubbiColors.secondaryForeground)
                Button {
                    if let url = URL(string: "message://") { openURL(url) }
                } label: {
                    Label("Abrir app de e-mail", systemImage: "envelope")
                        .font(.body.weight(.semibold))
                        .frame(maxWidth: .infinity, minHeight: 48)
                }
                .buttonStyle(.bordered)
                Text("Confira também a caixa de spam.")
                    .font(.footnote)
                    .foregroundStyle(CubbiColors.secondaryForeground)
                Text("Ou digite o código do e-mail").font(CubbiTypography.subheading)
                TextField("Código de 6 dígitos", text: $code)
                    .font(.title2.monospacedDigit())
                    .keyboardType(.numberPad)
                    .textContentType(.oneTimeCode)
                    .multilineTextAlignment(.center)
                    .padding(14)
                    .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
                    .focused($focused)
                    .disabled(model.pending)
                    .accessibilityLabel("Código de 6 dígitos")
                    .accessibilityIdentifier("auth.otp")
                    .onChange(of: code) { value in
                        let filtered = String(value.filter { $0.isASCII && $0.isNumber }.prefix(6))
                        if filtered != value {
                            code = filtered
                            return
                        }
                        model.clearError()
                        if filtered.count == 6 {
                            focused = false
                            Task { await model.verifyOTP(filtered) }
                        }
                    }
                if let message = model.errorMessage { AuthInlineError(message: message) }
                CubbiPrimaryButton(title: CubbiLocalization.text("Entrar"), isLoading: model.pending) {
                    focused = false
                    Task { await model.verifyOTP(code) }
                }
                .disabled(code.count != 6 || model.pending)
                TimelineView(.periodic(from: .now, by: 1)) { context in
                    let seconds = max(0, Int(ceil((model.resendAvailableAt ?? .distantPast).timeIntervalSince(context.date))))
                    Button {
                        code = ""
                        Task { await model.requestOTP(email: model.email, resending: true) }
                    } label: {
                        if seconds == 0 {
                            Text("Reenviar e-mail")
                        } else {
                            Text("Reenviar em \(seconds / 60):\(String(format: "%02d", seconds % 60))")
                        }
                    }
                    .disabled(seconds > 0 || model.pending)
                }
                .frame(maxWidth: .infinity)
            }
            .padding(20)
            .frame(maxWidth: 500)
            .frame(maxWidth: .infinity)
        }
        .task {
            if model.linkedCode.isEmpty { focused = true }
        }
    }
}

private struct ProfileNameView: View {
    @ObservedObject var model: AuthViewModel
    @State private var name = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Prazer em te conhecer")
                    .font(.headline)
                    .foregroundStyle(CubbiColors.primary)
                Text("Como podemos te chamar?")
                    .font(CubbiTypography.display)
                    .accessibilityAddTraits(.isHeader)
                Text("Você pode mudar isso depois no perfil.")
                    .foregroundStyle(CubbiColors.secondaryForeground)
                TextField("Seu nome", text: $name)
                    .textContentType(.name)
                    .textInputAutocapitalization(.words)
                    .submitLabel(.done)
                    .padding(14)
                    .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
                    .accessibilityIdentifier("profile.name")
                    .onSubmit(save)
                if let message = model.errorMessage { AuthInlineError(message: message) }
                CubbiPrimaryButton(title: CubbiLocalization.text("Continuar"), isLoading: model.pending, action: save)
                    .disabled(name.trimmingCharacters(in: .whitespacesAndNewlines).count < 2 || model.pending)
                Button("Sair da conta", role: .destructive) {
                    Task { await model.signOut() }
                }
                .disabled(model.pending)
            }
            .padding(20)
            .frame(maxWidth: 500)
            .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private func save() {
        Task { await model.updateName(name) }
    }
}

private struct AuthInlineError: View {
    let message: String

    var body: some View {
        Text(message)
            .font(.footnote)
            .foregroundStyle(CubbiColors.destructive)
            .accessibilityIdentifier("auth.error")
            .task(id: message) {
                if UIAccessibility.isVoiceOverRunning {
                    UIAccessibility.post(notification: .announcement, argument: message)
                }
            }
    }
}
