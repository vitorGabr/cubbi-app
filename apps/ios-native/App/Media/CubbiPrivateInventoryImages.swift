import CubbiCore
import Foundation
import SwiftUI

struct CubbiInventoryImageResult: Sendable {
    let image: CubbiDecodedImage
    let expiresAt: Date?
}

actor CubbiPrivateInventoryImages {
    nonisolated let identity = UUID()
    private let authority: PrivateInventoryImageAuthority
    private let cache: CubbiPrivateImageCache
    private var invalidated = false
    private var lastRevocation: UInt64 = 0

    init(scope: PrivateInventoryImageScope, api: APIClient, repository: NodeRepository) {
        authority = PrivateInventoryImageAuthority(scope: scope, api: api, repository: repository)
        cache = CubbiPrivateImageCache(scope: scope)
    }

    func load(
        _ reference: PrivateInventoryImageReference,
        epoch: InventoryImageEpoch,
        maxPixelSize: Int
    ) async throws -> CubbiInventoryImageResult {
        guard !invalidated else { throw PrivateInventoryImageError.inaccessible }
        do {
            let authorized = try await authority.authorize(reference, epoch: epoch, maxPixelSize: maxPixelSize)
            try Task.checkCancellation()
            guard !invalidated else { throw PrivateInventoryImageError.inaccessible }

            if let key = authorized.cacheKey, let cached = await cache.image(for: key) {
                let confirmed = try await authority.authorize(reference, epoch: epoch, maxPixelSize: maxPixelSize)
                try Task.checkCancellation()
                guard !invalidated, confirmed.cacheKey == key else { throw PrivateInventoryImageError.staleReference }
                return CubbiInventoryImageResult(image: cached, expiresAt: confirmed.expiresAt)
            }

            let decoded = try await CubbiSignedImageLoader.load(
                url: authorized.url, maxPixelSize: maxPixelSize
            )
            try Task.checkCancellation()
            let confirmed = try await authority.authorize(reference, epoch: epoch, maxPixelSize: maxPixelSize)
            guard !invalidated, confirmed.cacheKey == authorized.cacheKey,
                  PrivateInventoryImagePolicy.objectIdentity(confirmed.url) == PrivateInventoryImagePolicy.objectIdentity(authorized.url)
            else { throw PrivateInventoryImageError.staleReference }

            if let key = confirmed.cacheKey {
                await cache.store(decoded, for: key)
            }

            try Task.checkCancellation()
            let final = try await authority.authorize(reference, epoch: epoch, maxPixelSize: maxPixelSize)
            guard !invalidated, final.cacheKey == authorized.cacheKey else {
                throw PrivateInventoryImageError.inaccessible
            }
            return CubbiInventoryImageResult(image: decoded, expiresAt: final.expiresAt)
        } catch let error as PrivateInventoryImageError {
            await cache.evict(nodeID: reference.nodeID)
            throw error
        } catch CubbiSignedImageLoader.Failure.accessRejected {
            await cache.evict(nodeID: reference.nodeID)
            throw PrivateInventoryImageError.inaccessible
        }
    }

    func observe(_ epoch: InventoryImageEpoch) async {
        if !epoch.active {
            await invalidate()
        } else if epoch.revocations > lastRevocation {
            lastRevocation = epoch.revocations
            await cache.clear()
        }
    }

    func clearForMemoryPressure() async { await cache.clear() }

    func invalidate() async {
        invalidated = true
        await cache.invalidate()
    }
}

struct CubbiPrivateInventoryImage: View {
    let reference: PrivateInventoryImageReference
    var contentMode: ContentMode = .fill
    var maxPixelSize = 512

    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var display: Display?

    init(reference: PrivateInventoryImageReference, contentMode: ContentMode = .fill, maxPixelSize: Int = 512) {
        self.reference = reference
        self.contentMode = contentMode
        self.maxPixelSize = maxPixelSize
    }

    private struct Request: Equatable, Sendable {
        let reference: PrivateInventoryImageReference
        let loaderID: UUID
        let epoch: InventoryImageEpoch
        let maxPixelSize: Int
    }

    private struct Display {
        let request: Request
        let result: CubbiInventoryImageResult
    }

    private var requested: Request {
        Request(
            reference: reference,
            loaderID: session.privateImages.identity,
            epoch: session.imageEpoch,
            maxPixelSize: maxPixelSize
        )
    }

    var body: some View {
        let request = requested
        CubbiDecodedImageSurface(
            image: visibleImage(for: request),
            contentMode: contentMode
        )
        .task(id: request) {
            display = nil
            guard request.epoch.active, !Task.isCancelled else { return }

            do {
                let result = try await session.privateImages.load(
                    reference, epoch: request.epoch, maxPixelSize: maxPixelSize
                )
                try Task.checkCancellation()
                guard request == requested,
                      result.expiresAt.map({ $0 > Date() }) ?? true else { return }
                display = Display(request: request, result: result)

                if let expiry = result.expiresAt {
                    while expiry > Date() {
                        let delay = max(0, min(3600, expiry.timeIntervalSinceNow))
                        try await Task.sleep(nanoseconds: UInt64(delay * 1_000_000_000))
                    }
                    guard !Task.isCancelled, request == requested else { return }
                    display = nil
                }
            } catch {
                guard !Task.isCancelled, request == requested else { return }
                display = nil
            }
        }
    }

    private func visibleImage(for request: Request) -> CubbiDecodedImage? {
        guard request.epoch.active, let display, display.request == request,
              display.result.expiresAt.map({ $0 > Date() }) ?? true else { return nil }
        return display.result.image
    }
}
