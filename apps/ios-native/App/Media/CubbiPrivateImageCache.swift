import CubbiCore
import Foundation

actor CubbiPrivateImageCache {
    private var memory: BoundedPrivateImageMemory<CubbiDecodedImage>

    init(scope: PrivateInventoryImageScope) {
        memory = BoundedPrivateImageMemory(scope: scope, maximumBytes: 16 * 1_024 * 1_024, maximumEntries: 64)
    }

    func image(for key: PrivateInventoryImageKey) -> CubbiDecodedImage? {
        memory.value(for: key)
    }

    func store(_ image: CubbiDecodedImage, for key: PrivateInventoryImageKey) {
        guard max(image.cgImage.width, image.cgImage.height) <= key.maxPixelSize else { return }
        let (cost, overflow) = image.cgImage.bytesPerRow.multipliedReportingOverflow(by: image.cgImage.height)
        guard !overflow else { return }
        memory.insert(image, for: key, cost: cost)
    }

    func evict(nodeID: String) {
        memory.remove(nodeID: nodeID)
    }

    func clear() {
        memory.clear()
    }

    func invalidate() {
        memory.invalidate()
    }
}
