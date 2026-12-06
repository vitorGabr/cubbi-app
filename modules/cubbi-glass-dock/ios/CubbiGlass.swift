import UIKit

enum CubbiGlass {
  static let isAvailable: Bool = {
    if let requiresCompatibility = Bundle.main.object(forInfoDictionaryKey: "UIDesignRequiresCompatibility") as? Bool,
      requiresCompatibility {
      return false
    }
    #if compiler(>=6.2)
    if #available(iOS 26.0, *) {
      guard let glassEffectClass = NSClassFromString("UIGlassEffect") as? NSObject.Type else {
        return false
      }
      return glassEffectClass.responds(to: Selector(("effectWithStyle:")))
    }
    #endif
    return false
  }()

  static func userInterfaceStyle(for colorScheme: String?) -> UIUserInterfaceStyle {
    switch colorScheme {
    case "dark":
      return .dark
    case "light":
      return .light
    default:
      return .unspecified
    }
  }
}
