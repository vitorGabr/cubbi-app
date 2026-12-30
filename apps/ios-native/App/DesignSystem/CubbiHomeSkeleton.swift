import SwiftUI

struct CubbiHomeSkeleton: View {
    enum ContentKind: Equatable { case environments, items }
    let kind: ContentKind
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        Group {
            switch kind {
            case .environments:
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: dynamicTypeSize.isAccessibilitySize ? 1 : 2), spacing: 12) {
                    ForEach(0..<4) { _ in
                        VStack(alignment: .leading, spacing: 10) {
                            placeholder(width: 56, height: 56, radius: 14)
                            placeholder(width: 85, height: 16, radius: 6)
                            placeholder(width: 58, height: 12, radius: 4)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(14)
                        .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 18))
                    }
                }
            case .items:
                CubbiCard(style: .outlined) {
                    VStack(spacing: 12) {
                        ForEach(0..<3) { index in
                            HStack(spacing: 12) {
                                placeholder(width: 40, height: 40, radius: 10)
                                VStack(alignment: .leading, spacing: 6) {
                                    placeholder(width: 100, height: 16, radius: 5)
                                    placeholder(width: 70, height: 12, radius: 4)
                                }
                                Spacer(minLength: 0)
                            }
                            if index != 2 { Divider() }
                        }
                    }
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(kind == .environments ? CubbiLocalization.text("Carregando ambientes…") : CubbiLocalization.text("Carregando itens…"))
    }

    private func placeholder(width: CGFloat, height: CGFloat, radius: CGFloat) -> some View {
        RoundedRectangle(cornerRadius: radius)
            .fill(CubbiColors.secondary)
            .frame(width: width, height: height)
            .accessibilityHidden(true)
    }
}
