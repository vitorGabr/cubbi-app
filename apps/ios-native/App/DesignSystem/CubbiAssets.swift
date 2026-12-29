import SwiftUI
import UIKit

struct CubbiAssetImage: View {
    let name: String
    var fallbackSystemImage = "shippingbox"

    var body: some View {
        Group {
            if let image = UIImage(named: name) {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFit()
            } else {
                Image(systemName: fallbackSystemImage)
                    .resizable()
                    .scaledToFit()
                    .foregroundStyle(CubbiColors.primary)
            }
        }
        .accessibilityHidden(true)
    }
}

struct Cubbi3DIcon: View {
    let name: String
    let size: CGFloat

    @Environment(\.displayScale) private var displayScale

    private var resourceName: String {
        let required = size * displayScale
        let sizes = [96, 256, 384, 768]
        let variant = sizes.first(where: { CGFloat($0) >= required }) ?? 768
        return "icon-3d-\(name)-\(variant)"
    }

    var body: some View {
        CubbiAssetImage(name: resourceName)
            .frame(width: size, height: size)
            .accessibilityIgnoresInvertColors()
    }
}
