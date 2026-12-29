import CryptoKit
import Foundation
import ImageIO
import UniformTypeIdentifiers

struct CubbiPrivateImageKey: Hashable, Sendable {
    let imageID: String
    let maxPixelSize: Int
    let revision: String
}

struct CubbiPrivateImageLease: Sendable {
    fileprivate let cacheID: UUID
    fileprivate let key: CubbiPrivateImageKey
    fileprivate let revision: UInt64
}

actor CubbiPrivateImageCache {
    private final class DecodedBox: NSObject {
        let image: CubbiDecodedImage

        init(_ image: CubbiDecodedImage) {
            self.image = image
        }
    }

    nonisolated let identity = UUID()
    private let folder: URL
    private let diskLimit: Int
    private let memory = NSCache<NSString, DecodedBox>()
    private var invalidated = false
    private var revocationVersions: [String: UInt64] = [:]

    init(accountID: String, root: URL, diskLimit: Int = 64 * 1_024 * 1_024) {
        self.folder = root
            .appendingPathComponent("cubbi-private-images-v1", isDirectory: true)
            .appendingPathComponent(Self.digest(accountID), isDirectory: true)
        self.diskLimit = max(0, diskLimit)
        memory.totalCostLimit = 24 * 1_024 * 1_024
        memory.countLimit = 64
    }

    func lease(for key: CubbiPrivateImageKey) -> CubbiPrivateImageLease? {
        guard !invalidated else { return nil }
        return CubbiPrivateImageLease(
            cacheID: identity,
            key: key,
            revision: revocationVersions[key.imageID, default: 0]
        )
    }

    func isCurrent(_ lease: CubbiPrivateImageLease) -> Bool {
        !invalidated && lease.cacheID == identity
            && revocationVersions[lease.key.imageID, default: 0] == lease.revision
    }

    func image(for lease: CubbiPrivateImageLease) async -> CubbiDecodedImage? {
        guard isCurrent(lease) else { return nil }
        let key = lease.key
        let memoryKey = Self.memoryKey(key)

        if let box = memory.object(forKey: memoryKey) {
            return box.image
        }

        let file = location(for: key)
        guard FileManager.default.fileExists(atPath: file.path) else { return nil }
        guard let image = try? await CubbiImageProcessor.decode(
            sourceURL: file,
            maxPixelSize: key.maxPixelSize
        ) else {
            return nil
        }

        guard isCurrent(lease) else {
            return nil
        }

        try? FileManager.default.setAttributes([.modificationDate: Date()], ofItemAtPath: file.path)
        storeInMemory(image, key: key)
        return image
    }

    func store(_ image: CubbiDecodedImage, for lease: CubbiPrivateImageLease) throws {
        guard isCurrent(lease) else { return }
        let key = lease.key
        guard (1...4_096).contains(key.maxPixelSize),
              max(image.cgImage.width, image.cgImage.height) <= key.maxPixelSize else {
            throw CubbiMediaError.invalidImage
        }

        storeInMemory(image, key: key)
        guard diskLimit > 0 else { return }

        let file = location(for: key)
        let directory = file.deletingLastPathComponent()
        try FileManager.default.createDirectory(
            at: directory,
            withIntermediateDirectories: true,
            attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]
        )

        let staging = directory.appendingPathComponent(UUID().uuidString).appendingPathExtension("tmp")
        defer { CubbiMediaFiles.remove(staging) }
        guard let destination = CGImageDestinationCreateWithURL(
            staging as CFURL,
            UTType.jpeg.identifier as CFString,
            1,
            nil
        ) else {
            throw CubbiMediaError.invalidImage
        }

        CGImageDestinationAddImage(
            destination,
            image.cgImage,
            [kCGImageDestinationLossyCompressionQuality: 0.82] as CFDictionary
        )

        guard CGImageDestinationFinalize(destination) else { throw CubbiMediaError.invalidImage }
        try CubbiMediaFiles.protect(staging)
        if FileManager.default.fileExists(atPath: file.path) {
            _ = try FileManager.default.replaceItemAt(file, withItemAt: staging)
        } else {
            try FileManager.default.moveItem(at: staging, to: file)
        }
        trimDisk()
    }

    func evict(imageID: String) {
        revocationVersions[imageID, default: 0] &+= 1
        memory.removeAllObjects()
        CubbiMediaFiles.remove(imageFolder(imageID))
    }

    func invalidate() {
        invalidated = true
        memory.removeAllObjects()
        revocationVersions.removeAll()
        CubbiMediaFiles.remove(folder)
    }

    private func storeInMemory(_ image: CubbiDecodedImage, key: CubbiPrivateImageKey) {
        let (cost, overflow) = image.cgImage.bytesPerRow.multipliedReportingOverflow(by: image.cgImage.height)
        guard !overflow, cost <= memory.totalCostLimit else { return }
        memory.setObject(DecodedBox(image), forKey: Self.memoryKey(key), cost: cost)
    }

    private func imageFolder(_ imageID: String) -> URL {
        folder.appendingPathComponent(Self.digest(imageID), isDirectory: true)
    }

    private func location(for key: CubbiPrivateImageKey) -> URL {
        imageFolder(key.imageID)
            .appendingPathComponent(Self.digest("\(key.maxPixelSize)|\(key.revision)"))
            .appendingPathExtension("jpg")
    }

    private static func memoryKey(_ key: CubbiPrivateImageKey) -> NSString {
        "\(digest(key.imageID))|\(key.maxPixelSize)|\(digest(key.revision))" as NSString
    }

    private static func digest(_ value: String) -> String {
        SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    private func trimDisk() {
        let keys: [URLResourceKey] = [.isRegularFileKey, .contentModificationDateKey, .fileSizeKey]
        guard let enumerator = FileManager.default.enumerator(
            at: folder,
            includingPropertiesForKeys: keys,
            options: [.skipsHiddenFiles]
        ) else { return }

        var files: [(url: URL, bytes: Int, date: Date)] = []
        while let url = enumerator.nextObject() as? URL {
            guard url.pathExtension == "jpg",
                  let values = try? url.resourceValues(forKeys: Set(keys)),
                  values.isRegularFile == true else { continue }

            files.append((url, values.fileSize ?? 0, values.contentModificationDate ?? .distantPast))
        }

        var total = files.reduce(0) { $0 + $1.bytes }
        guard total > diskLimit else { return }

        for file in files.sorted(by: { $0.date < $1.date }) where total > diskLimit {
            do {
                try FileManager.default.removeItem(at: file.url)
                total -= file.bytes
            } catch {
                continue
            }
        }
    }
}
