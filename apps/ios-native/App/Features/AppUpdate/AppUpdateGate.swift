import CubbiCore
import SwiftUI

@MainActor
final class AppUpdateViewModel: ObservableObject {
    @Published private(set) var update: PlatformUpdate?
    private let service: AppVersionService
    private let defaults: UserDefaults
    private let currentVersion: String
    private var checkRevision: UInt64 = 0

    init(api: APIClient, currentVersion: String = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
         defaults: UserDefaults = .standard) {
        service = AppVersionService(api: api)
        self.currentVersion = currentVersion
        self.defaults = defaults
        if defaults.string(forKey: NativePreferenceKeys.dismissedAppVersion) == nil,
           let legacy = LegacyPreferenceReader.read(.dismissedVersion) {
            defaults.set(legacy, forKey: NativePreferenceKeys.dismissedAppVersion)
        }
    }

    func check() async {
        guard !currentVersion.isEmpty else { return }
        checkRevision &+= 1
        let revision = checkRevision
        do {
            let result = try await service.check(current: currentVersion,
                                                 dismissedVersion: defaults.string(forKey: NativePreferenceKeys.dismissedAppVersion))
            guard revision == checkRevision, !Task.isCancelled else { return }
            if let result, !result.required,
               defaults.string(forKey: NativePreferenceKeys.dismissedAppVersion) == result.latestVersion {
                update = nil
            } else {
                update = result
            }
        } catch {
            return
        }
    }

    func dismiss() {
        guard let update, !update.required else { return }
        checkRevision &+= 1
        defaults.set(update.latestVersion, forKey: NativePreferenceKeys.dismissedAppVersion)
        self.update = nil
    }
}

struct CubbiAppUpdateGate: ViewModifier {
    @ObservedObject var model: AppUpdateViewModel
    let language: AppLanguage
    @Environment(\.scenePhase) private var scenePhase

    func body(content: Content) -> some View {
        Group {
            if let update = model.update, update.required {
                AppUpdatePanel(update: update, language: language, onDismiss: model.dismiss)
            } else {
                content
                    .allowsHitTesting(model.update == nil)
                    .accessibilityHidden(model.update != nil)
                    .overlay {
                        if let update = model.update {
                            AppUpdatePanel(update: update, language: language, onDismiss: model.dismiss)
                                .zIndex(5)
                        }
                    }
            }
        }
            .task { await model.check() }
            .onChange(of: scenePhase) { phase in
                if phase == .active { Task { await model.check() } }
            }
    }
}

private struct AppUpdatePanel: View {
    let update: PlatformUpdate
    let language: AppLanguage
    let onDismiss: () -> Void
    @Environment(\.openURL) private var openURL
    private var text: SettingsLocalization { .init(language: language) }

    var body: some View {
        ZStack {
            Color.black.opacity(0.48)
                .ignoresSafeArea()
                .onTapGesture { if !update.required { onDismiss() } }
                .accessibilityHidden(true)

            GeometryReader { geometry in
                ScrollView {
                    VStack(spacing: 12) {
                        Image("icon-3d-confirmacao-256")
                            .resizable()
                            .scaledToFit()
                            .frame(width: 96, height: 96)
                            .accessibilityHidden(true)
                        Text(update.title ?? text.choose("Nova versão disponível", "New version available", "Nueva versión disponible"))
                            .font(CubbiTypography.title)
                            .multilineTextAlignment(.center)
                            .accessibilityAddTraits(.isHeader)
    
                        Text(update.message ?? text.choose("Atualize o Cubbi para continuar com tudo funcionando redondo.",
                                                          "Update Cubbi to keep everything running smoothly.",
                                                          "Actualiza Cubbi para que todo siga funcionando correctamente."))
                            .foregroundStyle(CubbiColors.mutedForeground)
                            .multilineTextAlignment(.center)
                        Text(text.choose("Versão", "Version", "Versión") + " " + update.latestVersion)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                        CubbiPrimaryButton(title: text.choose("Atualizar agora", "Update now", "Actualizar ahora")) {
                            guard PlatformUpdate.isTrustedStoreURL(update.storeUrl) else { return }
                            openURL(update.storeUrl)
                        }
                        if !update.required {
                            Button(text.choose("Agora não", "Not now", "Ahora no"), action: onDismiss)
                                .frame(minHeight: 44)
                                .buttonStyle(.plain)
                        }
                    }
                    .padding(24)
                    .frame(maxWidth: 360)
                    .background(CubbiColors.card, in: RoundedRectangle(cornerRadius: 28))
                    .padding(20)
                    .frame(maxWidth: .infinity, minHeight: geometry.size.height)
                }
                .scrollBounceBehavior(.basedOnSize)
            }
            .accessibilityAddTraits(.isModal)
        }
    }
}
