import AuthenticationServices
import SwiftUI

struct AuthFlowView: View {
    @ObservedObject var model: AuthViewModel

    var body: some View {
        Group {
            switch model.phase {
            case .booting:
                CubbiLoadingState(title: String(localized: "Carregando o Cubbi…"))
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
                    message: model.errorMessage ?? String(localized: "Não foi possível acessar sua conta."),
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
        let icon: String
        let title: LocalizedStringKey
        let description: LocalizedStringKey
    }

    let finish: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var index = 0

    private let slides = [
        Slide(icon: "localizacao", title: "Tudo tem um lugar", description: "Guarde onde cada coisa fica e encontre quando precisar."),
        Slide(icon: "camera", title: "Fotografe e pronto", description: "Tire uma foto do item na hora de guardar. Leva menos de 10 segundos."),
        Slide(icon: "cama", title: "Organize por ambiente", description: "Quarto, cozinha, garagem… crie os ambientes da sua casa e guarde cada item no lugar certo."),
        Slide(icon: "caixa-com-lupa", title: "Encontre em segundos", description: "Digite o nome e o Cubbi mostra o ambiente e o lugar exato.")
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
                .accessibilityLabel("Progresso")
            ScrollView {
                VStack(spacing: 25) {
                    Cubbi3DIcon(name: slides[index].icon, size: 140)
                        .accessibilityHidden(true)
                    Text(slides[index].title)
                        .font(.largeTitle.weight(.heavy))
                        .foregroundStyle(CubbiColors.foreground)
                        .accessibilityAddTraits(.isHeader)
                    Text(slides[index].description)
                        .font(.body)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                .id(index)
                .multilineTextAlignment(.center)
                .padding(.top, 36)
                .frame(maxWidth: .infinity)
            }
            CubbiPrimaryButton(
                title: index == slides.count - 1 ? String(localized: "Começar") : String(localized: "Próximo")
            ) {
                if index == slides.count - 1 { finish() } else { changeIndex(index + 1) }
            }
            .accessibilityIdentifier("auth.welcome.next")
        }
        .padding(20)
        .accessibilityIdentifier("auth.welcome")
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

private struct SignInView: View {
    @ObservedObject var model: AuthViewModel
    @Environment(\.colorScheme) private var colorScheme
    @State private var email = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                CubbiAssetImage(name: "brand-mark", fallbackSystemImage: "shippingbox")
                    .frame(width: 64, height: 64)
                    .accessibilityLabel("Cubbi")
                VStack(alignment: .leading, spacing: 8) {
                    Text("Tudo tem um lugar.")
                        .font(.largeTitle.weight(.heavy))
                        .accessibilityAddTraits(.isHeader)
                    Text("Guarde onde ficam suas coisas e encontre em segundos.")
                        .font(.body)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                .padding(.bottom, 22)

                Button {
                    Task { await model.signInWithGoogle() }
                } label: {
                    HStack {
                        Image(systemName: "globe")
                        Text("Continuar com Google")
                    }
                    .font(.body.weight(.semibold))
                    .frame(maxWidth: .infinity, minHeight: 48)
                }
                .buttonStyle(.bordered)
                .disabled(model.pending)

                SignInWithAppleButton(.continue, onRequest: model.prepareApple) { result in
                    Task { await model.finishApple(result) }
                }
                .signInWithAppleButtonStyle(colorScheme == .dark ? .white : .black)
                .frame(height: 48)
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
                    .accessibilityIdentifier("auth.email")
                    .onSubmit(send)
                    .disabled(model.pending)

                if let message = model.errorMessage { AuthInlineError(message: message) }

                CubbiPrimaryButton(title: String(localized: "Continuar com e-mail"), isLoading: model.pending, action: send)
                    .disabled(model.pending || email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    .accessibilityIdentifier("auth.email.send")

                HStack(spacing: 12) {
                    if let privacy = URL(string: "https://cubbi.site/politica-de-privacidade") { Link("Privacidade", destination: privacy) }
                    if let terms = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/") { Link("Termos", destination: terms) }
                }
                .font(.caption)
                .foregroundStyle(CubbiColors.secondaryForeground)
                .frame(maxWidth: .infinity)
            }
            .padding(20)
            .frame(maxWidth: 500)
            .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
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
                    .font(.largeTitle.weight(.heavy))
                    .accessibilityAddTraits(.isHeader)
                Text("Enviamos um link para \(model.email). Toque nele para entrar direto no app.")
                    .font(.body)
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
                Text("Ou digite o código do e-mail").font(.headline)
                TextField("Código de 6 dígitos", text: $code)
                    .font(.title2.monospacedDigit())
                    .keyboardType(.numberPad)
                    .textContentType(.oneTimeCode)
                    .multilineTextAlignment(.center)
                    .padding(14)
                    .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
                    .focused($focused)
                    .disabled(model.pending)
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
                CubbiPrimaryButton(title: String(localized: "Entrar"), isLoading: model.pending) {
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
                    .font(.largeTitle.weight(.heavy))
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
                CubbiPrimaryButton(title: String(localized: "Continuar"), isLoading: model.pending, action: save)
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
    }
}
