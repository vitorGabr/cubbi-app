import Foundation

public enum AppLanguage: String, Codable, Sendable, CaseIterable {
    case portuguese = "pt-BR"
    case english = "en"
    case spanish = "es"

    public static func match(_ languages: [String]) -> Self {
        for tag in languages {
            let prefix = tag.lowercased().split(whereSeparator: { $0 == "-" || $0 == "_" }).first
            switch prefix {
            case "pt": return .portuguese
            case "en": return .english
            case "es": return .spanish
            default: continue
            }
        }
        return .portuguese
    }

    public var accountDeletionWord: String {
        switch self {
        case .portuguese: "EXCLUIR"
        case .english: "DELETE"
        case .spanish: "ELIMINAR"
        }
    }
}

public enum LanguagePreference: String, Codable, CaseIterable, Sendable {
    case system
    case portuguese = "pt-BR"
    case english = "en"
    case spanish = "es"

    public func resolved(preferredLanguages: [String] = Locale.preferredLanguages) -> AppLanguage {
        AppLanguage(rawValue: rawValue) ?? AppLanguage.match(preferredLanguages)
    }
}

public enum ThemePreference: String, Codable, CaseIterable, Sendable {
    case system
    case light
    case dark
}

public struct AppPreferences: Codable, Equatable, Sendable {
    public var language: LanguagePreference
    public var theme: ThemePreference

    public init(language: LanguagePreference = .system, theme: ThemePreference = .system) {
        self.language = language
        self.theme = theme
    }
}

public enum NativePreferenceKeys {
    public static let theme = "cubbi.native.theme"
    public static let language = "cubbi.native.language"
    public static let dismissedAppVersion = "cubbi.native.dismissed-version"
}
