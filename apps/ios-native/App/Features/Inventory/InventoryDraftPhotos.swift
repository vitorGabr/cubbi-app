import CubbiCore
import PhotosUI
import SwiftUI

@MainActor
final class InventoryDraftPhotos: ObservableObject {
    @Published private(set) var batch = MediaPhotoBatch(images: [])
    @Published private(set) var preparing = false
    @Published private(set) var failures: [MediaBatchFailure] = []
    @Published private(set) var error: String?
    private var temporaryURLs: Set<URL> = []

    deinit {
        for url in temporaryURLs { CubbiMediaFiles.remove(url) }
    }

    func remaining(limit: Int) -> Int { max(0, limit - batch.drafts.count) }
    var hasPhotos: Bool { !batch.drafts.isEmpty }

    func add(_ urls: [URL], limit: Int) async {
        defer { for url in urls { CubbiMediaFiles.remove(url) } }
        guard !preparing, remaining(limit: limit) > 0 else { return }
        preparing = true
        error = nil
        defer { preparing = false }
        for url in urls.prefix(remaining(limit: limit)) {
            do {
                let prepared = try await CubbiImageProcessor.prepare(sourceURL: url, purpose: .nodePhoto)
                guard !Task.isCancelled else {
                    prepared.removeTemporaryFile()
                    return
                }
                temporaryURLs.insert(prepared.fileURL)
                batch.add([MediaFile(url: prepared.fileURL, sizeBytes: prepared.sizeBytes)], limit: limit)
            } catch {
                guard !Task.isCancelled else { return }
                self.error = CubbiLocalization.text("Uma das fotos não pôde ser preparada.")
            }
        }
    }

    func importPicked(_ items: [PhotosPickerItem], limit: Int) async {
        guard !preparing, remaining(limit: limit) > 0 else { return }
        preparing = true
        error = nil
        do {
            let files = try await CubbiPhotoPicker.load(items: items, maxCount: remaining(limit: limit))
            preparing = false
            await add(files, limit: limit)
        } catch {
            preparing = false
            if !Task.isCancelled { self.error = CubbiLocalization.text("Não foi possível abrir as fotos.") }
        }
    }

    func remove(_ draft: MediaPhotoDraft) {
        guard !preparing else { return }
        if case .local(let file, .unstarted) = draft.source {
            CubbiMediaFiles.remove(file.url)
            temporaryURLs.remove(file.url)
            batch.remove(draftID: draft.id)
        }
    }

    func makeCover(_ draft: MediaPhotoDraft) {
        guard !preparing else { return }
        batch.makeCover(draftID: draft.id)
        CubbiHaptics.selection()
    }

    func commit(nodeID: String, media: MediaClient) async {
        guard hasPhotos else { return }
        var working = batch
        failures = await working.commit(nodeID: nodeID, media: media)
        batch = working
        let retained = Set(batch.drafts.compactMap { draft -> URL? in
            if case .local(let file, _) = draft.source { return file.url }
            return nil
        })
        for url in temporaryURLs.subtracting(retained) {
            CubbiMediaFiles.remove(url)
            temporaryURLs.remove(url)
        }
    }

    func reset() {
        for url in temporaryURLs { CubbiMediaFiles.remove(url) }
        temporaryURLs.removeAll()
        batch = MediaPhotoBatch(images: [])
        failures = []
        error = nil
    }
}

struct InventoryDraftThumbnail: View {
    let url: URL
    @State private var image: CubbiDecodedImage?

    var body: some View {
        Group {
            if let image {
                Image(decorative: image.cgImage, scale: 1, orientation: .up)
                    .resizable()
                    .scaledToFill()
            } else {
                Image(systemName: "photo")
                    .foregroundStyle(CubbiColors.secondaryForeground)
            }
        }
        .frame(width: 72, height: 72)
        .background(CubbiColors.inset)
        .clipShape(RoundedRectangle(cornerRadius: 10))
        .task(id: url) {
            image = nil
            if let decoded = try? await CubbiImageProcessor.decode(sourceURL: url, maxPixelSize: 240), !Task.isCancelled {
                image = decoded
            }
        }
    }
}
