import CubbiCore
import PhotosUI
import SwiftUI

@MainActor
private final class NodePhotoManagerModel: ObservableObject {
    @Published var batch: MediaPhotoBatch?
    @Published private(set) var loading = false
    @Published private(set) var saving = false
    @Published private(set) var preparing = false
    @Published private(set) var progress: String?
    @Published var error: String?
    @Published var paywall = false

    let nodeID: String
    let media: MediaClient
    @Published private(set) var imagesPerNode: Int
    private var temporaryURLs: Set<URL> = []
    private var active = true

    deinit {
        for url in temporaryURLs { CubbiMediaFiles.remove(url) }
    }

    init(nodeID: String, media: MediaClient, imagesPerNode: Int) {
        self.nodeID = nodeID
        self.media = media
        self.imagesPerNode = max(1, imagesPerNode)
    }

    func updateLimit(_ value: Int) {
        imagesPerNode = max(1, value)
    }

    var remaining: Int { max(0, imagesPerNode - (batch?.drafts.count ?? 0)) }
    var busy: Bool { loading || saving || preparing }
    var hasChanges: Bool {
        guard let batch else { return false }
        let desired = batch.drafts.compactMap { draft -> String? in
            if case .saved(let image) = draft.source { return image.id }
            return nil
        }
        return desired.count != batch.drafts.count || desired != batch.acknowledgedImages.map(\.id)
    }

    func canPublish() async -> Bool {
        guard active, !Task.isCancelled else { return false }
        do {
            try await media.validateSession()
            return active && !Task.isCancelled
        } catch {
            if !Task.isCancelled { stop() }
            return false
        }
    }

    func load() async {
        guard active, !Task.isCancelled, !loading, batch == nil else { return }
        loading = true
        defer { loading = false; cleanupIfStopped() }
        do {
            let images = try await media.listImages(nodeID: nodeID)
            guard await canPublish() else { return }
            batch = MediaPhotoBatch(images: images)
            error = nil
        } catch {
            guard active, !Task.isCancelled else { return }
            self.error = MediaText.text("photos.loadFailed")
        }
    }

    func add(_ urls: [URL]) async {
        defer { for url in urls { CubbiMediaFiles.remove(url) } }
        guard active, !Task.isCancelled, !busy, remaining > 0 else { return }

        preparing = true
        defer { preparing = false; cleanupIfStopped() }
        guard await canPublish() else { return }
        for url in urls.prefix(remaining) {
            guard active, !Task.isCancelled else { return }
            do {
                let image = try await CubbiImageProcessor.prepare(sourceURL: url, purpose: .nodePhoto)
                guard await canPublish() else {
                    image.removeTemporaryFile()
                    return
                }
                guard remaining > 0 else {
                    image.removeTemporaryFile()
                    return
                }
                temporaryURLs.insert(image.fileURL)
                batch?.add([MediaFile(url: image.fileURL, sizeBytes: image.sizeBytes)], limit: imagesPerNode)
            } catch {
                if active && !Task.isCancelled { self.error = MediaText.text("photos.imageTooLarge") }
            }
        }
    }

    func remove(draft: MediaPhotoDraft) {
        guard active, !busy else { return }
        if case .local(let file, let checkpoint) = draft.source {
            if case .confirmationUncertain = checkpoint {
                error = MediaText.text("photos.uncertain")
                return
            }
            CubbiMediaFiles.remove(file.url)
            temporaryURLs.remove(file.url)
        }
        batch?.remove(draftID: draft.id)
    }

    func cover(_ id: String) {
        guard active, !busy else { return }
        batch?.makeCover(draftID: id)
        CubbiHaptics.selection()
    }

    func commit() async -> Bool {
        guard active, !Task.isCancelled, !busy, var working = batch else { return false }
        saving = true
        progress = nil
        error = nil
        defer {
            saving = false
            progress = nil
            cleanupIfStopped()
        }

        guard await canPublish() else { return false }
        let failures = await working.commit(nodeID: nodeID, media: media) { [weak self] done, total in
            await MainActor.run {
                guard let self, self.active, !Task.isCancelled else { return }
                self.progress = MediaText.text(
                    "photos.uploading",
                    ["current": String(done), "total": String(total)]
                )
            }
        }

        guard await canPublish() else { return false }
        batch = working
        let retainedFiles = Set(working.drafts.compactMap { draft -> URL? in
            guard case .local(let file, _) = draft.source else { return nil }
            return file.url
        })
        for url in temporaryURLs.subtracting(retainedFiles) {
            CubbiMediaFiles.remove(url)
            temporaryURLs.remove(url)
        }

        if let failure = failures.first?.failure {
            paywall = failures.contains { $0.failure.planLimitReached }
            error = MediaText.error(failure)
            CubbiHaptics.warning()
            return false
        }
        CubbiHaptics.success()
        return true
    }

    func stop() {
        active = false
        cleanupIfStopped()
    }

    private func cleanupIfStopped() {
        guard !active, !busy else { return }
        for url in temporaryURLs { CubbiMediaFiles.remove(url) }
        temporaryURLs.removeAll()
    }
}

struct NodePhotoManagerView: View {
    let nodeID: String
    let title: String
    let onChanged: () -> Void
    let onPaywall: () -> Void
    let isPremium: Bool
    let imagesPerNode: Int

    @Environment(\.dismiss) private var dismiss
    @StateObject private var model: NodePhotoManagerModel
    @StateObject private var work = MediaScreenWork()
    @State private var photos: [PhotosPickerItem] = []
    @State private var camera = false
    @State private var discard = false
    @State private var importing = false

    init(
        nodeID: String,
        title: String,
        media: MediaClient,
        imagesPerNode: Int,
        isPremium: Bool = false,
        onChanged: @escaping () -> Void = {},
        onPaywall: @escaping () -> Void = {}
    ) {
        self.nodeID = nodeID
        self.title = title
        self.isPremium = isPremium
        self.imagesPerNode = imagesPerNode
        self.onChanged = onChanged
        self.onPaywall = onPaywall
        _model = StateObject(wrappedValue: NodePhotoManagerModel(
            nodeID: nodeID, media: media, imagesPerNode: imagesPerNode
        ))
    }

    var body: some View {
        NavigationStack {
            Group {
                if model.loading {
                    CubbiLoadingState()
                } else if let batch = model.batch {
                    photoList(batch)
                } else {
                    CubbiErrorState(message: model.error ?? MediaText.text("photos.loadFailed")) {
                        work.start { await model.load() }
                    }
                }
            }
            .background(CubbiColors.background)
            .navigationTitle(MediaText.text("photos.manage.title"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(MediaText.text("close")) { close() }
                        .disabled(model.busy || importing || work.running)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(MediaText.text("photos.manage.ok")) { save() }
                        .disabled(model.busy || importing || work.running || model.batch == nil)
                }
                ToolbarItem(placement: .bottomBar) {
                    if let batch = model.batch, batch.drafts.count > 1 {
                        EditButton().disabled(model.busy || importing || work.running)
                    }
                }
            }
            .task { await model.load() }
            .onChange(of: imagesPerNode) { value in model.updateLimit(value) }
            .fullScreenCover(isPresented: $camera) {
                CubbiCameraCaptureView(
                    maxCount: model.remaining,
                    hint: MediaText.text(isPremium ? "photos.camera.hintPremium" : "photos.camera.hint")
                ) { urls in
                    if !work.start({ await model.add(urls) }) {
                        for url in urls { CubbiMediaFiles.remove(url) }
                    }
                }
            }
            .confirmationDialog(MediaText.text("photos.discardTitle"), isPresented: $discard) {
                Button(MediaText.text("photos.discard"), role: .destructive) { work.cancel(); model.stop(); dismiss() }
                Button(MediaText.text("cancel"), role: .cancel) {}
            } message: { Text(MediaText.text("photos.discardBody")) }
            .onChange(of: photos) { selection in
                guard !selection.isEmpty, !importing else { return }
                if !work.start({ await importPhotos(selection) }) { photos = [] }
            }
            .onChange(of: model.paywall) { required in
                if required { onPaywall(); model.paywall = false }
            }
        }
        .interactiveDismissDisabled(model.hasChanges || model.busy || importing || work.running)
        .onDisappear {
            if work.cancel(), model.busy || importing { model.stop() }
        }
    }

    private func photoList(_ batch: MediaPhotoBatch) -> some View {
        List {
            Section {
                Text(title).font(CubbiTypography.heading)
                Text(MediaText.text("photos.countOfMax", [
                    "current": String(batch.drafts.count), "max": String(model.imagesPerNode)
                ]))
                .foregroundStyle(CubbiColors.secondaryForeground)
                if batch.drafts.isEmpty {
                    Text(MediaText.text("photos.empty"))
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                ForEach(Array(batch.drafts.enumerated()), id: \.element.id) { index, draft in
                    HStack(spacing: 14) {
                        preview(draft)
                            .frame(width: 74, height: 74)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                        VStack(alignment: .leading, spacing: 6) {
                            Text(MediaText.text("photos.photoNOfItem", [
                                "current": String(index + 1), "total": String(batch.drafts.count)
                            ]))
                            if index == 0 {
                                Text(MediaText.text("photos.coverPhoto"))
                                    .foregroundStyle(CubbiColors.primary)
                            }
                            if case .local(_, .confirmationUncertain(_)) = draft.source {
                                Text(MediaText.text("photos.pending"))
                                    .foregroundStyle(CubbiColors.warning)
                                    .font(.caption)
                            }
                        }
                        Spacer()
                        if index != 0 {
                            Button {
                                model.cover(draft.id)
                            } label: {
                                Image(systemName: "star")
                            }
                            .accessibilityLabel(MediaText.text("photos.setAsCover"))
                            .buttonStyle(.borderless)
                            .disabled(model.busy || importing || work.running)
                        }
                    }
                    .swipeActions {
                        Button(role: .destructive) { model.remove(draft: draft) } label: {
                            Label(MediaText.text("photos.removePhoto"), systemImage: "trash")
                        }
                        .disabled(model.busy || importing || work.running)
                    }
                    .contextMenu {
                        Button { model.cover(draft.id) } label: {
                            Label(MediaText.text("photos.setAsCover"), systemImage: "star")
                        }
                        Button(role: .destructive) { model.remove(draft: draft) } label: {
                            Label(MediaText.text("photos.removePhoto"), systemImage: "trash")
                        }
                    }
                }
                .onMove { source, destination in
                    guard !model.busy, !work.running else { return }
                    model.batch?.drafts.move(fromOffsets: source, toOffset: destination)
                }
                Text(MediaText.text("photos.manage.hint"))
                    .font(CubbiTypography.caption)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            }
            Section {
                Button { requestCamera() } label: {
                    Label(MediaText.text("photos.manage.takePhoto"), systemImage: "camera")
                }
                .disabled(model.busy || importing || work.running)
                if model.remaining > 0 {
                    PhotosPicker(
                        selection: $photos,
                        maxSelectionCount: model.remaining,
                        selectionBehavior: .ordered,
                        matching: .images
                    ) {
                        Label(MediaText.text("photos.manage.gallery"), systemImage: "photo.on.rectangle")
                    }
                    .disabled(model.busy || importing || work.running)
                }
                if model.preparing || importing {
                    ProgressView(MediaText.text("photos.processing"))
                } else if model.saving {
                    ProgressView(model.progress ?? MediaText.text("photos.saving"))
                }
                if let error = model.error {
                    Text(error)
                        .foregroundStyle(CubbiColors.destructive)
                        .font(CubbiTypography.caption)
                }
            }
        }
    }

    @ViewBuilder
    private func preview(_ draft: MediaPhotoDraft) -> some View {
        switch draft.source {
        case .saved(let image):
            CubbiRemoteImage(url: URL(string: image.url), maxPixelSize: 256, expiresAt: image.urlExpiresAt) {
                model.error = MediaText.text("photos.loadFailed")
            }
        case .local(let file, _):
            CubbiLocalMediaImage(url: file.url, maxPixelSize: 256)
        }
    }

    private func requestCamera() {
        if model.remaining > 0 {
            camera = true
        } else if !isPremium {
            onPaywall()
        } else {
            model.error = MediaText.text("photos.limitBody", ["max": String(model.imagesPerNode)])
        }
    }

    private func importPhotos(_ items: [PhotosPickerItem]) async {
        guard !importing, !Task.isCancelled, await model.canPublish() else { return }
        importing = true
        defer { photos = []; importing = false }
        do {
            let urls = try await CubbiPhotoPicker.load(items: items, maxCount: model.remaining)
            await model.add(urls)
        } catch {
            if !Task.isCancelled, await model.canPublish() {
                model.error = MediaText.text("photos.galleryUnavailableBody")
            }
        }
    }

    private func save() {
        work.start {
            let succeeded = await model.commit()
            guard !Task.isCancelled, await model.canPublish() else { return }
            onChanged()
            if succeeded { model.stop(); dismiss() }
        }
    }

    private func close() {
        if model.hasChanges { discard = true } else { model.stop(); dismiss() }
    }
}
