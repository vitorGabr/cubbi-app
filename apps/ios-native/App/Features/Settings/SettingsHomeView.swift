import CubbiCore
import SwiftUI

struct SettingsPlanSummary: Equatable {
    let title: String
    let detail: String
    let premium: Bool
}

@MainActor
struct SettingsActions {
    let subscription: () -> Void
    let environments: () -> Void
    let items: () -> Void
    let insights: () -> Void
    let reminders: () -> Void
    let signOut: () -> Void
    let beforeAccountDelete: () async -> Void
    let accountDeleted: () -> Void
}

struct SettingsHomeView: View {
    @ObservedObject var preferences: SettingsPreferencesModel
    let auth: AuthService
    let accountID: String
    let generation: UInt64
    let environmentCount: Int?
    let itemCount: Int?
    let reminderTime: String?
    let plan: SettingsPlanSummary?
    let actions: SettingsActions

    @State private var user: AuthUser?
    @State private var loadingProfile = false
    @State private var showingAppearance = false
    @State private var showingLanguage = false
    @Environment(\.openURL) private var openURL

    private var text: SettingsLocalization { .init(language: preferences.resolvedLanguage) }

    var body: some View {
        List {
            Section {
                if let user {
                    NavigationLink {
                        SettingsProfileView(
                            user: user,
                            auth: auth,
                            accountID: accountID,
                            generation: generation,
                            preferences: preferences,
                            plan: plan,
                            openSubscription: actions.subscription,
                            signOut: actions.signOut,
                            beforeAccountDelete: actions.beforeAccountDelete,
                            accountDeleted: actions.accountDeleted,
                            onUserUpdate: { self.user = $0 }
                        )
                    } label: {
                        HStack(spacing: 12) {
                            SettingsAvatar(user: user, size: 48)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(user.name)
                                    .font(CubbiTypography.bodyStrong)
                                Text(user.email)
                                    .font(.footnote)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .padding(.vertical, 6)
                    }
                } else if loadingProfile {
                    ProgressView(text.choose("Carregando perfil…", "Loading profile…", "Cargando perfil…"))
                } else {
                    Button(text.choose("Carregar perfil", "Load profile", "Cargar perfil")) {
                        Task { await loadProfile() }
                    }
                }
                Button {
                    actions.subscription()
                } label: {
                    HStack(spacing: 12) {
                        Image("icon-3d-caixa-aberta-96")
                            .resizable()
                            .scaledToFit()
                            .frame(width: 44, height: 44)
                            .accessibilityHidden(true)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(plan?.title ?? text.choose("Assinatura", "Subscription", "Suscripción"))
                                .font(CubbiTypography.bodyStrong)
                                .foregroundStyle(CubbiColors.foreground)
                            Text(plan?.detail ?? text.choose("Ver seu plano", "View your plan", "Ver tu plan"))
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }
                        Spacer(minLength: 0)
                        Image(systemName: "chevron.right")
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(.secondary)
                            .accessibilityHidden(true)
                    }
                }
            }
            Section(text.choose("Organização", "Organization", "Organización")) {
                row(text.choose("Meus ambientes", "My spaces", "Mis ambientes"), icon: "sofa",
                    value: environmentCount.map { String($0) }, action: actions.environments)
                row(text.choose("Todos os itens", "All items", "Todos los objetos"), icon: "tag",
                    value: itemCount.map { String($0) }, action: actions.items)
                row(text.choose("Resumo da casa", "Home overview", "Resumen de la casa"), icon: "chart.bar",
                    action: actions.insights)
            }
            Section(text.choose("Preferências", "Preferences", "Preferencias")) {
                row(text.choose("Lembretes", "Reminders", "Recordatorios"), icon: "bell", value: reminderTime,
                    action: actions.reminders)
                row(text.choose("Aparência", "Appearance", "Apariencia"), icon: "moon",
                    value: text.themeTitle(preferences.theme)) { showingAppearance = true }
                row(text.choose("Idioma", "Language", "Idioma"), icon: "globe",
                    value: text.languageTitle(preferences.language)) { showingLanguage = true }
            }
            Section(text.choose("Suporte", "Support", "Soporte")) {
                row(text.choose("Ajuda", "Help", "Ayuda"), icon: "questionmark.circle") {
                    var components = URLComponents()
                    components.scheme = "mailto"
                    components.path = "macstudios.info@gmail.com"
                    components.queryItems = [URLQueryItem(name: "subject", value: text.choose("Ajuda Onde Tá", "Onde Tá help", "Ayuda Onde Tá"))]
                    if let url = components.url { openURL(url) }
                }
                row(text.choose("Política de privacidade", "Privacy policy", "Política de privacidad"), icon: "lock") {
                    if let url = URL(string: "https://cubbi.site/politica-de-privacidade") { openURL(url) }
                }
            }
            Section {
                Text(versionLabel)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
                    .listRowBackground(Color.clear)
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(text.choose("Mais", "More", "Más"))
        .task(id: accountID) { await loadProfile() }
        .sheet(isPresented: $showingAppearance) {
            SettingsAppearanceSheet(preferences: preferences)
        }
        .sheet(isPresented: $showingLanguage) {
            SettingsLanguageSheet(preferences: preferences)
        }
    }

    private var versionLabel: String {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String
        return "Cubbi " + version + (build.map { " (\($0))" } ?? "")
    }

    private func loadProfile() async {
        guard !loadingProfile else { return }
        loadingProfile = true
        defer { loadingProfile = false }
        guard let session = await auth.session(), session.user.id == accountID, !Task.isCancelled else { return }
        user = session.user
    }

    private func row(_ title: String, icon: String, value: String? = nil, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack {
                Label(title, systemImage: icon)
                    .foregroundStyle(CubbiColors.foreground)
                Spacer(minLength: 12)
                if let value {
                    Text(value)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Image(systemName: "chevron.right")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .accessibilityHidden(true)
            }
            .frame(minHeight: 32)
        }
        .buttonStyle(.plain)
    }
}

struct SettingsAvatar: View {
    let user: AuthUser
    let size: CGFloat

    var body: some View {
        Group {
            if let raw = user.image, let url = URL(string: raw), url.scheme == "https", url.host != nil,
               url.user == nil, url.password == nil {
                CubbiRemoteImage(url: url, maxPixelSize: Int(size * 3))
            } else {
                ZStack {
                    CubbiColors.accent
                    Text(initials)
                        .font(.system(size: size * 0.30, weight: .semibold))
                        .foregroundStyle(CubbiColors.accentForeground)
                }
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .accessibilityHidden(true)
    }

    private var initials: String {
        let parts = user.name.split(whereSeparator: { $0.isWhitespace })
        let result = parts.prefix(2).compactMap(\.first).map(String.init).joined().uppercased()
        return result.isEmpty ? "?" : result
    }
}
