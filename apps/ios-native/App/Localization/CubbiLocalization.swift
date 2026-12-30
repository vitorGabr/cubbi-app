import CubbiCore
import Foundation

enum CubbiLocalization {
    private struct Context {
        let bundle: Bundle
        let locale: Locale
    }

    static var language: AppLanguage {
        let stored = UserDefaults.standard.string(forKey: NativePreferenceKeys.language)
        let preference = stored.flatMap(LanguagePreference.init(rawValue:)) ?? .system
        return preference.resolved()
    }

    static var locale: Locale {
        Locale(identifier: language.rawValue)
    }

    static func text(_ key: String.LocalizationValue) -> String {
        let context = context()
        return String(localized: key, bundle: context.bundle, locale: context.locale)
    }

    static func table(_ key: String, table: String, fallback: String) -> String {
        let context = context()
        return NSLocalizedString(key, tableName: table, bundle: context.bundle, value: fallback, comment: "")
    }

    private static func context() -> Context {
        let selected = language
        let bundle = localizedBundle(for: selected) ?? localizedBundle(for: .portuguese) ?? .main
        return Context(bundle: bundle, locale: Locale(identifier: selected.rawValue))
    }

    private static func localizedBundle(for language: AppLanguage) -> Bundle? {
        guard let path = Bundle.main.path(forResource: language.rawValue, ofType: "lproj") else {
            return nil
        }
        return Bundle(path: path)
    }
}
