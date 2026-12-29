import CubbiCore
import SwiftUI

struct SettingsAppearanceSheet: View {
    @ObservedObject var preferences: SettingsPreferencesModel
    @Environment(\.dismiss) private var dismiss
    private var text: SettingsLocalization { .init(language: preferences.resolvedLanguage) }

    var body: some View {
        NavigationStack {
            List(ThemePreference.allCases, id: \.rawValue) { option in
                Button {
                    preferences.selectTheme(option)
                } label: {
                    SettingsOptionRow(
                        title: text.themeTitle(option), detail: text.themeDetail(option),
                        systemImage: icon(option), selected: preferences.theme == option
                    )
                }
                .buttonStyle(.plain)
            }
            .navigationTitle(text.choose("Aparência", "Appearance", "Apariencia"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(text.choose("Concluído", "Done", "Listo")) { dismiss() }
                }
            }
        }
        .presentationDragIndicator(.visible)
        .presentationDetents([.medium, .large])
    }

    private func icon(_ option: ThemePreference) -> String {
        switch option {
        case .system: "iphone"
        case .light: "sun.max"
        case .dark: "moon.stars"
        }
    }
}

struct SettingsLanguageSheet: View {
    @ObservedObject var preferences: SettingsPreferencesModel
    @Environment(\.dismiss) private var dismiss
    private var text: SettingsLocalization { .init(language: preferences.resolvedLanguage) }

    var body: some View {
        NavigationStack {
            List(LanguagePreference.allCases, id: \.rawValue) { option in
                Button {
                    preferences.selectLanguage(option)
                } label: {
                    SettingsOptionRow(
                        title: text.languageTitle(option),
                        detail: option == .system ? text.choose("Usa o idioma do aparelho", "Uses your device language", "Usa el idioma del dispositivo") : nil,
                        systemImage: option == .system ? "iphone" : "globe",
                        selected: preferences.language == option
                    )
                }
                .buttonStyle(.plain)
            }
            .navigationTitle(text.choose("Idioma", "Language", "Idioma"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(text.choose("Concluído", "Done", "Listo")) { dismiss() }
                }
            }
        }
        .presentationDragIndicator(.visible)
        .presentationDetents([.medium, .large])
    }
}

private struct SettingsOptionRow: View {
    let title: String
    let detail: String?
    let systemImage: String
    let selected: Bool

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: systemImage)
                .font(.title3)
                .foregroundStyle(selected ? CubbiColors.accentForeground : CubbiColors.foreground)
                .frame(width: 44, height: 44)
                .background(selected ? CubbiColors.accent : CubbiColors.secondary, in: RoundedRectangle(cornerRadius: 12))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(CubbiTypography.bodyStrong)
                if let detail {
                    Text(detail)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            Spacer()
            Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                .foregroundStyle(selected ? CubbiColors.primary : CubbiColors.mutedForeground)
                .accessibilityHidden(true)
        }
        .frame(minHeight: 52)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
