import Foundation

public struct MediaPhotoDraft: Identifiable, Equatable, Sendable {
    public enum Source: Equatable, Sendable {
        case saved(NodeImage)
        case local(MediaFile, MediaImageCheckpoint)
    }

    public let id: String
    public var source: Source

    public init(saved image: NodeImage) {
        id = "saved-" + image.id
        source = .saved(image)
    }

    public init(local file: MediaFile) {
        id = UUID().uuidString
        source = .local(file, .unstarted)
    }

    public var imageID: String? {
        switch source {
        case .saved(let image): image.id
        case .local(_, let checkpoint): checkpoint.imageID
        }
    }
}

public struct MediaPhotoBatch: Equatable, Sendable {
    public var drafts: [MediaPhotoDraft]
    public private(set) var acknowledgedImages: [NodeImage]

    public init(images: [NodeImage]) {
        acknowledgedImages = images
        drafts = images.map(MediaPhotoDraft.init(saved:))
    }

    public mutating func makeCover(draftID: String) {
        guard let index = drafts.firstIndex(where: { $0.id == draftID }), index > 0 else { return }
        let selected = drafts.remove(at: index)
        drafts.insert(selected, at: 0)
    }

    public mutating func remove(draftID: String) {
        drafts.removeAll { $0.id == draftID }
    }

    public mutating func add(_ files: [MediaFile], limit: Int) {
        let available = max(0, limit - drafts.count)
        drafts.append(contentsOf: files.prefix(available).map(MediaPhotoDraft.init(local:)))
    }

    public mutating func commit(
        nodeID: String,
        media: MediaClient,
        progress: @escaping @Sendable (Int, Int) async -> Void = { _, _ in }
    ) async -> [MediaBatchFailure] {
        var failures: [MediaBatchFailure] = []
        do {
            try await media.validateSession()
            let alreadySaved = drafts.compactMap { draft -> String? in
                guard case .saved(let image) = draft.source else { return nil }
                return image.id
            }
            if alreadySaved.count == drafts.count && alreadySaved == acknowledgedImages.map(\.id) {
                return []
            }
            let actual = try await media.listImages(nodeID: nodeID)
            try reconcile(actual)
            let retainedIDs = Set(drafts.compactMap(\.imageID))
            for image in acknowledgedImages where !retainedIDs.contains(image.id) {
                do {
                    try await media.deleteImage(nodeID: nodeID, imageID: image.id)
                    acknowledgedImages.removeAll { $0.id == image.id }
                } catch {
                    failures.append(.init(draftID: image.id, failure: MediaClient.failure(error)))
                }
            }
            if !failures.isEmpty { return failures }

            let pending: [PendingUpload] = drafts.compactMap { draft in
                guard case .local(let file, let checkpoint) = draft.source else { return nil }
                return PendingUpload(draftID: draft.id, file: file, checkpoint: checkpoint)
            }

            let attempts = await Self.upload(
                pending: pending, nodeID: nodeID, media: media, progress: progress
            )
            for (draftID, attempt) in attempts {
                guard let index = drafts.firstIndex(where: { $0.id == draftID }),
                      case .local(let file, _) = drafts[index].source else { continue }
                switch attempt.checkpoint {
                case .completed(let image):
                    drafts[index].source = .saved(image)
                    if !acknowledgedImages.contains(where: { $0.id == image.id }) {
                        acknowledgedImages.append(image)
                    }
                default:
                    drafts[index].source = .local(file, attempt.checkpoint)
                }
                if let failure = attempt.failure {
                    failures.append(.init(draftID: draftID, failure: failure))
                }
            }
            try await media.validateSession()
            let confirmed = try await media.listImages(nodeID: nodeID)
            try reconcile(confirmed)
            failures.removeAll { failure in
                guard failure.failure == .confirmationUncertain,
                      let id = failure.draftID,
                      let draft = drafts.first(where: { $0.id == id }) else { return false }
                if case .saved = draft.source { return true }
                return false
            }
            let desired = drafts.compactMap { draft -> String? in
                guard case .saved(let image) = draft.source else { return nil }
                return image.id
            }
            let remoteOrder = acknowledgedImages.map(\.id)
            guard Set(remoteOrder) == Set(desired) else { throw MediaFailure.remoteChanged }
            if desired != remoteOrder {
                acknowledgedImages = try await media.orderImages(nodeID: nodeID, imageIDs: desired)
            }
        } catch {
            failures.append(.init(draftID: nil, failure: MediaClient.failure(error)))
        }
        return failures
    }

    private mutating func reconcile(_ actual: [NodeImage]) throws {
        let knownIDs = Set(acknowledgedImages.map(\.id) + drafts.compactMap(\.imageID))
        let actualIDs = Set(actual.map(\.id))
        guard actualIDs.isSubset(of: knownIDs) else { throw MediaFailure.remoteChanged }

        let byID = Dictionary(uniqueKeysWithValues: actual.map { ($0.id, $0) })
        for index in drafts.indices {
            switch drafts[index].source {
            case .saved(let saved):
                guard let updated = byID[saved.id] else { throw MediaFailure.remoteChanged }
                drafts[index].source = .saved(updated)
            case .local(_, let checkpoint):
                if let id = checkpoint.imageID, let saved = byID[id] {
                    drafts[index].source = .saved(saved)
                }
            }
        }
        acknowledgedImages = actual
    }

    private struct PendingUpload: Sendable {
        let draftID: String
        let file: MediaFile
        let checkpoint: MediaImageCheckpoint
    }

    private static func upload(
        pending: [PendingUpload],
        nodeID: String,
        media: MediaClient,
        progress: @escaping @Sendable (Int, Int) async -> Void
    ) async -> [(String, MediaImageAttempt)] {
        await withTaskGroup(of: (String, MediaImageAttempt).self) { group in
            var iterator = pending.makeIterator()
            var attempts: [(String, MediaImageAttempt)] = []
            for _ in 0..<min(3, pending.count) {
                if let next = iterator.next() {
                    group.addTask {
                        (next.draftID, await media.advanceImageUpload(
                            nodeID: nodeID, file: next.file, checkpoint: next.checkpoint
                        ))
                    }
                }
            }
            while let attempt = await group.next() {
                attempts.append(attempt)
                await progress(attempts.count, pending.count)
                if !Task.isCancelled, let next = iterator.next() {
                    group.addTask {
                        (next.draftID, await media.advanceImageUpload(
                            nodeID: nodeID, file: next.file, checkpoint: next.checkpoint
                        ))
                    }
                }
            }
            return attempts
        }
    }
}

public struct MediaBatchFailure: Equatable, Sendable {
    public let draftID: String?
    public let failure: MediaFailure
}
