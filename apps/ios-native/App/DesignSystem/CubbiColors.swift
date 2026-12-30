import SwiftUI
import UIKit

enum CubbiColors {
    static var background: Color { adaptive(0xFFFFFF, 0x0D1211) }
    static var foreground: Color { adaptive(0x111827, 0xF3F5F4) }
    static var secondaryForeground: Color { adaptive(0x5C6B68, 0xB7C4C0) }
    static var mutedForeground: Color { adaptive(0x6B7280, 0x9AA4A0) }
    static var card: Color { adaptive(0xFFFFFF, 0x161D1B) }
    static var inset: Color { adaptive(0xF7F8F8, 0x0B0F0E) }
    static var primary: Color { adaptive(0x0A4A44, 0x2F9E8F) }
    static var primaryForeground: Color { adaptive(0xFFFFFF, 0x0D1211) }
    static var primaryStrong: Color { adaptive(0x063831, 0x3CB8A5) }
    static var brand: Color { adaptive(0x062E2A, 0xD6E9E4) }
    static var accent: Color { adaptive(0xE8F2EF, 0x12302B) }
    static var accentForeground: Color { adaptive(0x0A4A44, 0x4FC4B1) }
    static var secondary: Color { adaptive(0xF2F4F5, 0x1F2725) }
    static var surfaceUsage: Color { adaptive(0xF5F7F5, 0x1B2320) }
    static var border: Color { adaptive(0xE3E8E6, 0x253029, highContrast: (0x71867F, 0x829B8D)) }
    static var borderSoft: Color { adaptive(0xEEF0F2, 0x1E2624, highContrast: (0x71867F, 0x829B8D)) }
    static var cardShadow: Color {
        Color(uiColor: UIColor { traits in
            traits.userInterfaceStyle == .dark || traits.accessibilityContrast == .high
                ? .clear : rgb(0x111827).withAlphaComponent(0.05)
        })
    }
    static var destructive: Color { adaptive(0xC22F20, 0xFF9D91) }
    static var destructiveSoft: Color { adaptive(0xFFEDEA, 0x3B1E1A) }
    static var warning: Color { adaptive(0x8F5A13, 0xE6B264) }
    static var warningSoft: Color { adaptive(0xFBF3DF, 0x33280F) }
    static var success: Color { adaptive(0x063831, 0x4FC4B1) }
    static var successSoft: Color { adaptive(0xE8F2EF, 0x12302B) }
    static var info: Color { adaptive(0x2B62C2, 0x8DB8FF) }
    static var cameraBackground: Color { Color(uiColor: rgb(0x0B0F0E)) }
    static var cameraSurface: Color { Color(uiColor: rgb(0x141B19)) }
    static var cameraAccent: Color { Color(uiColor: rgb(0x3FD3A9)) }

    static func tint(_ name: String) -> Color {
        switch name {
        case "blue": adaptive(0xE6F1FC, 0x14243B)
        case "peach": adaptive(0xFFEDEA, 0x3B1E1A)
        case "yellow": adaptive(0xFBF3DF, 0x33280F)
        case "teal": adaptive(0xDDEDE8, 0x103129)
        case "slate": adaptive(0xEEF0F2, 0x1E2624)
        case "sand": adaptive(0xF6EEDF, 0x2E2716)
        case "orange": adaptive(0xFDE8DA, 0x3A2114)
        case "sky": adaptive(0xE4F2F9, 0x14262F)
        case "rose": adaptive(0xFCE8EC, 0x35181F)
        default: accent
        }
    }

    private static func adaptive(_ light: UInt32, _ dark: UInt32,
                                 highContrast: (light: UInt32, dark: UInt32)? = nil) -> Color {
        Color(uiColor: UIColor { traits in
            let isDark = traits.userInterfaceStyle == .dark
            if traits.accessibilityContrast == .high, let highContrast {
                return rgb(isDark ? highContrast.dark : highContrast.light)
            }
            return rgb(isDark ? dark : light)
        })
    }

    private static func rgb(_ hex: UInt32) -> UIColor {
        UIColor(
            red: CGFloat((hex >> 16) & 0xFF) / 255,
            green: CGFloat((hex >> 8) & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255,
            alpha: 1
        )
    }
}
