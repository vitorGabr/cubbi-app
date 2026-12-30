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
    private var operationID = UUID()

    deinit {
        for url in temporaryURLs { CubbiMediaFiles.remove(url) }
    }

    func remaining(limit: Int) -> Int { max(0, limit - batch.drafts.count) }
    var hasPhotos: Bool { !batch.drafts.isEmpty }

    func add(_ urls: [URL], limit: Int, validate: @MainActor () async throws -> Void) async {
        defer { for url in urls { CubbiMediaFiles.remove(url) } }
        guard !preparing, remaining(limit: limit) > 0 else { return }
        let ticket = UUID()
        operationID = ticket
        preparing = true
        error = nil
        defer { if operationID == ticket { preparing = false } }
        await prepare(urls, limit: limit, ticket: ticket, validate: validate)
    }

    func importPicked(_ items: [PhotosPickerItem], limit: Int,
                      validate: @MainActor () async throws -> Void) async {
        guard !preparing, remaining(limit: limit) > 0 else { return }
        let ticket = UUID()
        operationID = ticket
        preparing = true
        error = nil
        defer { if operationID == ticket { preparing = false } }
        do {
            try await validate()
            guard !Task.isCancelled, operationID == ticket else { return }
            let files = try await CubbiPhotoPicker.load(items: items, maxCount: remaining(limit: limit))
            defer { for url in files { CubbiMediaFiles.remove(url) } }
            try await validate()
            guard !Task.isCancelled, operationID == ticket else { return }
            await prepare(files, limit: limit, ticket: ticket, validate: validate)
        } catch {
            if !Task.isCancelled, operationID == ticket {
                self.error = CubbiLocalization.text("Não foi possível abrir as fotos.")
            }
        }
    }

    private func prepare(_ urls: [URL], limit: Int, ticket: UUID,
                         validate: @MainActor () async throws -> Void) async {
        for url in urls.prefix(remaining(limit: limit)) {
            do {
                try await validate()
                guard !Task.isCancelled, operationID == ticket else { return }
                let prepared = try await CubbiImageProcessor.prepare(sourceURL: url, purpose: .nodePhoto)
                do {
                    try await validate()
                    guard !Task.isCancelled, operationID == ticket else {
                        prepared.removeTemporaryFile()
                        return
                    }
                } catch {
                    prepared.removeTemporaryFile()
                    throw error
                }
                temporaryURLs.insert(prepared.fileURL)
                batch.add([MediaFile(url: prepared.fileURL, sizeBytes: prepared.sizeBytes)], limit: limit)
            } catch {
                guard !Task.isCancelled, operationID == ticket else { return }
                self.error = CubbiLocalization.text("Uma das fotos não pôde ser preparada.")
                if ExtrasAccessFailure.isDenied(error) { return }
            }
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

    func canMove(_ draft: MediaPhotoDraft, offset: Int) -> Bool {
        guard !preparing, let index = batch.drafts.firstIndex(where: { $0.id == draft.id }) else { return false }
        return batch.drafts.indices.contains(index + offset)
    }

    func move(_ draft: MediaPhotoDraft, offset: Int) {
        guard canMove(draft, offset: offset), let index = batch.drafts.firstIndex(where: { $0.id == draft.id }) else { return }
        batch.drafts.swapAt(index, index + offset)
        CubbiHaptics.selection()
    }

    func makeCover(_ draft: MediaPhotoDraft) {
        guard !preparing else { return }
        batch.makeCover(draftID: draft.id)
        CubbiHaptics.selection()
    }

    func commit(nodeID: String, media: MediaClient, validate: @MainActor () async throws -> Void) async {
        guard hasPhotos, !preparing else { return }
        let ticket = UUID()
        operationID = ticket
        preparing = true
        defer { if operationID == ticket { preparing = false } }
        do { try await validate() } catch { return }
        guard !Task.isCancelled, operationID == ticket else { return }
        var working = batch
        let result = await working.commit(nodeID: nodeID, media: media)
        do { try await validate() } catch { return }
        guard !Task.isCancelled, operationID == ticket else { return }
        failures = result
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
        operationID = UUID()
        preparing = false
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
