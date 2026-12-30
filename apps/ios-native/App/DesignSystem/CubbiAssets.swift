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

struct CubbiBrandMark: View {
    let size: CGFloat
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.displayScale) private var displayScale

    private var preferredAsset: String {
        let tier = size * displayScale <= 128 ? "128" : "512"
        let appearance = colorScheme == .dark ? "light" : "green"
        return "brand-mark-\(appearance)-\(tier)"
    }

    var body: some View {
        Group {
            if let image = UIImage(named: preferredAsset) {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFit()
            } else {
                CubbiAssetImage(name: "brand-mark")
                    .padding(4)
                    .background(Color(red: 0.02, green: 0.22, blue: 0.19), in: RoundedRectangle(cornerRadius: size * 0.22))
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
        .accessibilityIgnoresInvertColors()
    }
}

struct CubbiBrandHeader: View {
    var body: some View {
        HStack(spacing: 8) {
            CubbiBrandMark(size: 36)
            Text(verbatim: "cubbi")
                .font(CubbiTypography.wordmark)
                .tracking(-0.9)
                .lineLimit(1)
                .minimumScaleFactor(0.65)
                .foregroundStyle(CubbiColors.brand)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Cubbi")
        .accessibilityAddTraits(.isHeader)
    }
}

enum CubbiEnvironmentIcon {
    static func tint(for name: String) -> Color {
        let tint: String
        switch name {
        case "cama": tint = "blue"
        case "panela": tint = "peach"
        case "cabide": tint = "mint"
        case "chave-de-boca": tint = "yellow"
        case "sofa": tint = "teal"
        case "carro": tint = "slate"
        case "mala-de-viagem", "caixa-aberta": tint = "sand"
        case "caixa-de-ferramentas": tint = "orange"
        case "banheiro": tint = "sky"
        case "livro": tint = "rose"
        default: tint = "sand"
        }
        return CubbiColors.tint(tint)
    }
}
