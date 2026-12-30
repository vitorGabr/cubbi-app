import SwiftUI

struct CubbiLocalMediaImage: View {
    let url: URL
    var maxPixelSize = 512

    @State private var image: CubbiDecodedImage?

    var body: some View {
        GeometryReader { geometry in
            ZStack {
                CubbiColors.inset
                if let image {
                    Image(decorative: image.cgImage, scale: 1)
                        .resizable()
                        .scaledToFill()
                        .frame(width: geometry.size.width, height: geometry.size.height)
                        .clipped()
                } else {
                    Image(systemName: "photo").foregroundStyle(CubbiColors.mutedForeground)
                }
            }
        }
        .accessibilityHidden(true)
        .task(id: url) {
            image = nil
            let loaded = try? await CubbiImageProcessor.decode(sourceURL: url, maxPixelSize: maxPixelSize)
            guard !Task.isCancelled else { return }
            image = loaded
        }
    }
}
