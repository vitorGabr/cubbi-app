import CubbiCore
import PhotosUI
import SwiftUI

@MainActor
private final class PhotoCatalogModel: ObservableObject {
    enum Phase: Equatable {
        case capture
        case analyzing
        case review
    }

    @Published private(set) var phase: Phase = .capture
    @Published var drafts: [PhotoCatalogDraft] = []
    @Published private(set) var sourceURL: URL?
    @Published private(set) var saving = false
    @Published private(set) var saveBlocked = false
    @Published var error: String?

    @Published private(set) var remainingNodeSlots: Int?
    private let media: MediaClient
    private let placeID: String
    private let placeParentID: String?
    private var originalFile: URL?
    private var scanFile: MediaFile?
    private var checkpoint: MediaScanCheckpoint = .unstarted
    private var active = true

    init(media: MediaClient, placeID: String, placeParentID: String?, remainingNodeSlots: Int?) {
        self.media = media
        self.placeID = placeID
        self.placeParentID = placeParentID
        self.remainingNodeSlots = remainingNodeSlots.map { max(0, $0) }
    }

    deinit {
        if let originalFile { CubbiMediaFiles.remove(originalFile) }
        if let file = scanFile { CubbiMediaFiles.remove(file.url) }
    }

    func updateRemainingNodeSlots(_ value: Int?) {
        remainingNodeSlots = value.map { max(0, $0) }
    }

    var busy: Bool { phase == .analyzing || saving }
    var selectedCount: Int { drafts.filter(\.isSaveable).count }
    var exceedsPlan: Bool { remainingNodeSlots.map { selectedCount > $0 } ?? false }

    var canRetry: Bool {
        guard sourceURL != nil, !busy else { return false }
        switch checkpoint {
        case .analysisUncertain, .reservationUncertain, .completed: return false
        case .reserved(let ticket):
            let formatter = ISO8601DateFormatter()
            formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            let fraction = formatter.date(from: ticket.expiresAt)
            formatter.formatOptions = [.withInternetDateTime]
            guard let date = fraction ?? formatter.date(from: ticket.expiresAt) else { return false }
            return date > Date()
        default: return true
        }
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

    func choose(_ url: URL) async {
        guard active, !Task.isCancelled, !busy, !saveBlocked, await canPublish() else {
            CubbiMediaFiles.remove(url)
            return
        }

        cleanupFiles()
        sourceURL = url
        originalFile = url
        checkpoint = .unstarted
        drafts = []
        await analyze()
    }

    func analyze() async {
        guard active, !Task.isCancelled, let sourceURL, !busy, !saveBlocked else { return }
        phase = .analyzing
        error = nil
        defer {
            if phase == .analyzing { phase = .capture }
            cleanupIfStopped()
        }
        guard await canPublish() else { return }

        do {
            let file: MediaFile
            if let scanFile {
                file = scanFile
            } else {
                let prepared = try await CubbiImageProcessor.prepare(sourceURL: sourceURL, purpose: .catalogScan)
                guard await canPublish() else {
                    prepared.removeTemporaryFile()
                    return
                }
                file = MediaFile(url: prepared.fileURL, sizeBytes: prepared.sizeBytes)
                scanFile = file
            }

            let attempt = await media.advancePhotoScan(placeID: placeID, file: file, checkpoint: checkpoint)
            checkpoint = attempt.checkpoint
            guard await canPublish() else { return }
            if case .completed(let suggestions) = checkpoint {
                drafts = suggestions.map(PhotoCatalogDraft.init(suggestion:))
                phase = .review
                if drafts.isEmpty { CubbiHaptics.warning() } else { CubbiHaptics.success() }
            } else {
                phase = .capture
                if let failure = attempt.failure {
                    error = failure.requiresReconciliation ? MediaText.error(failure) : MediaText.text("catalog.error")
                }
                CubbiHaptics.error()
            }
        } catch {
            guard active, !Task.isCancelled else { return }
            phase = .capture
            self.error = MediaText.text("catalog.error")
        }
    }

    func save(locale: String) async -> SaveOutcome {
        guard active, !Task.isCancelled, !busy, !saveBlocked, !exceedsPlan else { return .rejected }
        let items = drafts.compactMap { $0.result(locale: locale) }
        guard !items.isEmpty, items.count <= MediaClient.maximumCatalogItems else { return .rejected }

        saving = true
        error = nil
        defer { saving = false; cleanupIfStopped() }
        guard await canPublish() else { return .rejected }

        do {
            _ = try await media.savePhotoItems(placeID: placeID, items: items)
            saveBlocked = true
            guard await canPublish() else { return .rejected }

            if placeParentID != nil, let sourceURL, active, !Task.isCancelled {
                if let prepared = try? await CubbiImageProcessor.prepare(sourceURL: sourceURL, purpose: .nodePhoto) {
                    defer { prepared.removeTemporaryFile() }
                    guard await canPublish() else { return .rejected }
                    let file = MediaFile(url: prepared.fileURL, sizeBytes: prepared.sizeBytes)
                    _ = await media.advanceImageUpload(nodeID: placeID, file: file)
                }
            }

            guard await canPublish() else { return .rejected }
            CubbiHaptics.success()
            return .saved
        } catch {
            guard active, !Task.isCancelled else {
                saveBlocked = true
                return .rejected
            }
            let failure = MediaClient.failure(error)
            if failure == .saveUncertain {
                saveBlocked = true
                self.error = MediaText.error(failure)
                return .uncertain
            }
            self.error = MediaText.error(failure)
            return failure.planLimitReached ? .paywall : .rejected
        }
    }

    enum SaveOutcome {
        case saved
        case uncertain
        case paywall
        case rejected
    }

    func stop() {
        active = false
        cleanupIfStopped()
    }

    private func cleanupIfStopped() {
        guard !active, !busy else { return }
        cleanupFiles()
    }

    private func cleanupFiles() {
        if let sourceURL { CubbiMediaFiles.remove(sourceURL) }
        if let scanFile { CubbiMediaFiles.remove(scanFile.url) }
        sourceURL = nil
        originalFile = nil
        scanFile = nil
    }
}

struct PhotoCatalogView: View {
    let placeID: String
    let placeTitle: String
    let onChanged: () -> Void
    let onPaywall: () -> Void
    let remainingNodeSlots: Int?

    @Environment(\.dismiss) private var dismiss
    @Environment(\.locale) private var locale
    @StateObject private var model: PhotoCatalogModel
    @StateObject private var work = MediaScreenWork()
    @State private var camera = false
    @State private var photo: PhotosPickerItem?
    @State private var importing = false
    @State private var discard = false
    @State private var retake = false

    init(
        placeID: String,
        placeTitle: String,
        placeParentID: String?,
        media: MediaClient,
        remainingNodeSlots: Int? = nil,
        onChanged: @escaping () -> Void = {},
        onPaywall: @escaping () -> Void = {}
    ) {
        self.placeID = placeID
        self.placeTitle = placeTitle
        self.onChanged = onChanged
        self.onPaywall = onPaywall
        self.remainingNodeSlots = remainingNodeSlots
        _model = StateObject(wrappedValue: PhotoCatalogModel(
            media: media, placeID: placeID, placeParentID: placeParentID,
            remainingNodeSlots: remainingNodeSlots
        ))
    }

    var body: some View {
        NavigationStack {
            Group {
                switch model.phase {
                case .capture: intro
                case .analyzing: analyzing
                case .review: review
                }
            }
            .background(CubbiColors.background)
            .navigationTitle(MediaText.text("catalog.title"))
            .navigationBarTitleDisplayMode(.inline)
            .onChange(of: remainingNodeSlots) { value in model.updateRemainingNodeSlots(value) }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(MediaText.text("close")) { close() }
                        .disabled(model.busy || importing || work.running)
                }
            }
            .fullScreenCover(isPresented: $camera) {
                CubbiCameraCaptureView(maxCount: 1, hint: MediaText.text("catalog.cameraHint")) { files in
                    guard let first = files.first else { return }
                    for extra in files.dropFirst() { CubbiMediaFiles.remove(extra) }
                    if !work.start({ await model.choose(first) }) {
                        CubbiMediaFiles.remove(first)
                    }
                }
            }
            .onChange(of: photo) { selected in
                guard let selected, !importing else { return }
                if !work.start({ await importPhoto(selected) }) { photo = nil }
            }
            .confirmationDialog(MediaText.text("catalog.discardTitle"), isPresented: $discard) {
                Button(MediaText.text("catalog.discard"), role: .destructive) { finish() }
                Button(MediaText.text("cancel"), role: .cancel) {}
            } message: { Text(MediaText.text("catalog.discardBody")) }
            .confirmationDialog(MediaText.text("catalog.discardTitle"), isPresented: $retake) {
                Button(MediaText.text("catalog.retake"), role: .destructive) { camera = true }
                Button(MediaText.text("cancel"), role: .cancel) {}
            } message: { Text(MediaText.text("catalog.discardBody")) }
        }
        .interactiveDismissDisabled(model.busy || importing || work.running || (!model.saveBlocked && model.selectedCount > 0))
        .onDisappear {
            if work.cancel(), model.busy || importing { model.stop() }
        }
    }

    private var intro: some View {
        ScrollView {
            VStack(spacing: 20) {
                Cubbi3DIcon(name: "camera", size: 108)
                Text(MediaText.text("catalog.destination", ["place": placeTitle]))
                    .font(CubbiTypography.heading)
                    .multilineTextAlignment(.center)
                Text(MediaText.text("catalog.tip"))
                    .font(CubbiTypography.body)
                    .foregroundStyle(CubbiColors.secondaryForeground)
                    .multilineTextAlignment(.center)
                if let error = model.error {
                    Text(error)
                        .font(CubbiTypography.body)
                        .foregroundStyle(CubbiColors.destructive)
                    if model.canRetry {
                        Button(MediaText.text("retry")) { work.start { await model.analyze() } }
                            .disabled(work.running)
                    }
                }
                CubbiPrimaryButton(title: MediaText.text("catalog.takePhoto"), systemImage: "camera") {
                    camera = true
                }
                .disabled(importing || work.running)
                PhotosPicker(selection: $photo, matching: .images) {
                    Label(MediaText.text("catalog.fromGallery"), systemImage: "photo.on.rectangle")
                        .frame(minHeight: 44)
                }
                .disabled(importing || work.running)
                if importing { ProgressView() }
            }
            .frame(maxWidth: .infinity)
            .padding(24)
        }
    }

    private var analyzing: some View {
        VStack(spacing: 14) {
            if let url = model.sourceURL {
                CubbiLocalMediaImage(url: url, maxPixelSize: 512)
                    .frame(width: 160, height: 160)
                    .clipShape(RoundedRectangle(cornerRadius: 24))
            }
            CubbiLoadingState(title: MediaText.text("catalog.analyzing"))
            Text(MediaText.text("catalog.analyzingHint"))
                .foregroundStyle(CubbiColors.secondaryForeground)
        }
        .padding()
    }

    @ViewBuilder
    private var review: some View {
        if model.drafts.isEmpty {
            CubbiEmptyState(
                title: MediaText.text("catalog.emptyTitle"),
                message: MediaText.text("catalog.emptyDescription"),
                systemImage: "shippingbox.and.arrow.backward",
                actionTitle: MediaText.text("catalog.retake")
            ) { camera = true }
        } else {
            List {
                Section {
                    HStack(spacing: 14) {
                        if let url = model.sourceURL {
                            CubbiLocalMediaImage(url: url, maxPixelSize: 160)
                                .frame(width: 66, height: 66)
                                .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                        VStack(alignment: .leading, spacing: 4) {
                            Text(MediaText.count("catalog.found", model.drafts.count))
                                .foregroundStyle(CubbiColors.primary)
                            Text(MediaText.text("catalog.reviewTitle"))
                                .font(CubbiTypography.heading)
                            Text(placeTitle).foregroundStyle(CubbiColors.secondaryForeground)
                        }
                    }
                    HStack {
                        Text(MediaText.text("catalog.selectedCount", [
                            "selected": String(model.drafts.filter(\.selected).count),
                            "total": String(model.drafts.count)
                        ]))
                        Spacer()
                        let all = model.drafts.allSatisfy(\.selected)
                        Button(MediaText.text(all ? "catalog.selectNone" : "catalog.selectAll")) {
                            for index in model.drafts.indices { model.drafts[index].selected = !all }
                            CubbiHaptics.selection()
                        }
                    }
                    Text(MediaText.text("catalog.reviewHint"))
                        .font(CubbiTypography.caption)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                Section {
                    ForEach($model.drafts) { $draft in
                        VStack(alignment: .leading, spacing: 12) {
                            HStack(spacing: 12) {
                                Cubbi3DIcon(name: PhotoCatalogIconGuess.guess(title: draft.title, locale: locale.identifier), size: 44)
                                VStack(alignment: .leading, spacing: 4) {
                                    TextField(MediaText.text("catalog.titlePlaceholder"), text: Binding(
                                        get: { draft.title },
                                        set: { draft.title = String($0.prefix(200)) }
                                    ))
                                    if let brand = draft.brand {
                                        Text(brand).font(CubbiTypography.caption)
                                            .foregroundStyle(CubbiColors.secondaryForeground)
                                    }
                                    if let color = draft.color {
                                        Text(color).font(CubbiTypography.caption)
                                            .foregroundStyle(CubbiColors.secondaryForeground)
                                    }
                                }
                                Toggle(isOn: $draft.selected) {
                                    Text(MediaText.text("catalog.include", ["title": draft.title]))
                                }
                                .labelsHidden()
                                .accessibilityLabel(MediaText.text("catalog.include", ["title": draft.title]))
                            }
                            Stepper(
                                value: $draft.quantity,
                                in: 1...MediaClient.maximumQuantity
                            ) {
                                Text(MediaText.text("catalog.quantity") + ": " + String(draft.quantity))
                            }
                        }
                        .opacity(draft.selected ? 1 : 0.6)
                    }
                    Button { model.drafts.append(PhotoCatalogDraft()) } label: {
                        Label(MediaText.text("catalog.addItem"), systemImage: "plus")
                    }
                    Button {
                        if model.selectedCount > 0 { retake = true } else { camera = true }
                    } label: {
                        Label(MediaText.text("catalog.retake"), systemImage: "camera")
                    }
                }
                .disabled(model.saving || model.saveBlocked || work.running)
            }
            .safeAreaInset(edge: .bottom) {
                VStack(spacing: 10) {
                    if model.exceedsPlan, let slots = model.remainingNodeSlots {
                        HStack {
                            Text(MediaText.count("catalog.planRemaining", slots))
                                .foregroundStyle(CubbiColors.warning)
                            Spacer()
                            Button(MediaText.text("catalog.seePlans"), action: onPaywall)
                        }
                    }
                    if model.selectedCount > MediaClient.maximumCatalogItems {
                        Text(MediaText.text("catalog.max"))
                            .foregroundStyle(CubbiColors.warning)
                    }
                    if let error = model.error {
                        Text(error)
                            .font(CubbiTypography.caption)
                            .foregroundStyle(CubbiColors.destructive)
                    }
                    if model.saveBlocked {
                        CubbiPrimaryButton(title: MediaText.text("photos.reload"), action: finish)
                            .disabled(model.saving || work.running)
                    } else {
                        CubbiPrimaryButton(
                            title: model.selectedCount == 0 ? MediaText.text("catalog.saveNone") : MediaText.count("catalog.save", model.selectedCount),
                            systemImage: "checkmark",
                            isLoading: model.saving
                        ) { save() }
                        .disabled(model.selectedCount == 0 || model.exceedsPlan || model.selectedCount > MediaClient.maximumCatalogItems || work.running)
                    }
                }
                .padding()
                .background(.regularMaterial)
            }
        }
    }

    private func importPhoto(_ selected: PhotosPickerItem) async {
        guard !importing, !Task.isCancelled, await model.canPublish() else { return }
        importing = true
        defer { importing = false; photo = nil }

        do {
            if let url = try await CubbiPhotoPicker.load(items: [selected], maxCount: 1).first {
                await model.choose(url)
            }
        } catch {
            if !Task.isCancelled, await model.canPublish() {
                model.error = MediaText.text("photos.galleryUnavailableBody")
            }
        }
    }

    private func save() {
        work.start {
            let outcome = await model.save(locale: locale.identifier)
            guard !Task.isCancelled, await model.canPublish() else { return }
            switch outcome {
            case .saved:
                onChanged()
                finish()
            case .uncertain:
                onChanged()
            case .paywall:
                onPaywall()
            case .rejected:
                break
            }
        }
    }

    private func close() {
        if !model.saveBlocked && model.selectedCount > 0 {
            discard = true
        } else {
            finish()
        }
    }

    private func finish() {
        work.cancel()
        model.stop()
        dismiss()
    }
}
