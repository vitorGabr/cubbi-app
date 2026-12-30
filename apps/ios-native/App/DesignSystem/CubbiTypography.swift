import SwiftUI
import UIKit

@MainActor
enum CubbiTypography {
    static var display: Font { font("ExtraBold", size: 34, relativeTo: .largeTitle, weight: .heavy) }
    static var title: Font { font("ExtraBold", size: 28, relativeTo: .title, weight: .heavy) }
    static var heading: Font { font("ExtraBold", size: 22, relativeTo: .title2, weight: .heavy) }
    static var subheading: Font { font("Bold", size: 17, relativeTo: .headline, weight: .bold) }
    static var body: Font { font("Regular", size: 17, relativeTo: .body, weight: .regular) }
    static var bodyStrong: Font { font("Bold", size: 17, relativeTo: .body, weight: .bold) }
    static var subheadline: Font { font("Regular", size: 15, relativeTo: .subheadline, weight: .regular) }
    static var subheadlineStrong: Font { font("SemiBold", size: 15, relativeTo: .subheadline, weight: .semibold) }
    static var wordmark: Font { font("ExtraBold", size: 28, relativeTo: .title2, weight: .heavy) }
    static var caption: Font { font("Regular", size: 13, relativeTo: .footnote, weight: .regular) }
    static var label: Font { font("SemiBold", size: 12, relativeTo: .caption, weight: .semibold) }

    private static func font(
        _ suffix: String,
        size: CGFloat,
        relativeTo style: Font.TextStyle,
        weight: Font.Weight
    ) -> Font {
        let name = "PlusJakartaSans-\(suffix)"
        guard UIFont(name: name, size: size) != nil else {
            return .system(style, design: .default, weight: weight)
        }
        return .custom(name, size: size, relativeTo: style)
    }
}

enum CubbiSpacing {
    static let compact: CGFloat = 8
    static let regular: CGFloat = 12
    static let section: CGFloat = 20
    static let screen: CGFloat = 20
    static let panelRadius: CGFloat = 22
    static let sheetRadius: CGFloat = 28
    static let minimumTarget: CGFloat = 44
}
