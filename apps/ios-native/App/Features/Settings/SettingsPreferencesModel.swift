import CubbiCore
import Foundation
import SwiftUI

@MainActor
final class SettingsPreferencesModel: ObservableObject {
    @Published private(set) var theme: ThemePreference
    @Published private(set) var language: LanguagePreference
    private let preferences: UserDefaults
    private let api: APIClient
    private var contextTask: Task<Void, Never>?

    init(api: APIClient, preferences: UserDefaults = .standard) {
        self.api = api
        self.preferences = preferences
        let themeValue = preferences.string(forKey: NativePreferenceKeys.theme)
            ?? LegacyPreferenceReader.read(.theme)
        let languageValue = preferences.string(forKey: NativePreferenceKeys.language)
            ?? LegacyPreferenceReader.read(.language)
        theme = themeValue.flatMap(ThemePreference.init(rawValue:)) ?? .system
        language = languageValue.flatMap(LanguagePreference.init(rawValue:)) ?? .system
        preferences.set(theme.rawValue, forKey: NativePreferenceKeys.theme)
        preferences.set(language.rawValue, forKey: NativePreferenceKeys.language)
    }

    var resolvedLanguage: AppLanguage { language.resolved() }

    var locale: Locale { Locale(identifier: resolvedLanguage.rawValue) }

    var colorScheme: ColorScheme? {
        switch theme {
        case .system: nil
        case .light: .light
        case .dark: .dark
        }
    }

    func selectTheme(_ selection: ThemePreference) {
        guard selection != theme else { return }
        theme = selection
        preferences.set(selection.rawValue, forKey: NativePreferenceKeys.theme)
        CubbiHaptics.selection()
    }

    func selectLanguage(_ selection: LanguagePreference) {
        guard selection != language else { return }
        language = selection
        preferences.set(selection.rawValue, forKey: NativePreferenceKeys.language)
        CubbiHaptics.selection()
        contextTask?.cancel()
        contextTask = Task { [weak self] in
            guard let self, !Task.isCancelled else { return }
            await self.applyAPIContext()
        }
    }

    func applyAPIContext() async {
        let resolved = resolvedLanguage
        await api.setLocale(resolved.rawValue)
        guard !Task.isCancelled else { return }
        await api.setTimeZone(TimeZone.current.identifier)
        if resolved != resolvedLanguage, !Task.isCancelled {
            await api.setLocale(resolvedLanguage.rawValue)
        }
    }
}

struct SettingsLocalization {
    let language: AppLanguage

    func choose(_ portuguese: String, _ english: String, _ spanish: String) -> String {
        switch language {
        case .portuguese: portuguese
        case .english: english
        case .spanish: spanish
        }
    }

    func themeTitle(_ value: ThemePreference) -> String {
        switch value {
        case .system: choose("Sistema", "System", "Sistema")
        case .light: choose("Claro", "Light", "Claro")
        case .dark: choose("Escuro", "Dark", "Oscuro")
        }
    }

    func themeDetail(_ value: ThemePreference) -> String {
        switch value {
        case .system: choose("Acompanha o tema do aparelho", "Uses your device appearance", "Sigue el tema del dispositivo")
        case .light: choose("Sempre claro", "Always light", "Siempre claro")
        case .dark: choose("Sempre escuro", "Always dark", "Siempre oscuro")
        }
    }

    func languageTitle(_ value: LanguagePreference) -> String {
        switch value {
        case .system: choose("Sistema", "System", "Sistema")
        case .portuguese: "Português (Brasil)"
        case .english: "English"
        case .spanish: "Español"
        }
    }
}
