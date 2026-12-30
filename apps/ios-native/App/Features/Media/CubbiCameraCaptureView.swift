import PhotosUI
import SwiftUI
import UIKit

@MainActor
private final class CameraCaptureModel: ObservableObject {
    let controller = CubbiCameraController()
    @Published private(set) var ready = false
    @Published private(set) var taking = false
    @Published private(set) var error: String?
    @Published private(set) var permissionDenied = false
    @Published private(set) var flash: CubbiCameraFlash = .auto
    @Published private(set) var files: [URL] = []

    private var ownedFiles = Set<URL>()
    private var position: CubbiCameraPosition = .back
    private var desiredActive = false
    private var revision: UInt64 = 0
    private var lifecycle: Task<Void, Never>?

    deinit {
        for file in ownedFiles { CubbiMediaFiles.remove(file) }
    }

    func append(_ urls: [URL]) {
        ownedFiles.formUnion(urls)
        files.append(contentsOf: urls)
    }

    func remove(_ url: URL) {
        files.removeAll { $0 == url }
        ownedFiles.remove(url)
        CubbiMediaFiles.remove(url)
    }

    func takeFiles() -> [URL] {
        let result = files
        files = []
        ownedFiles.removeAll()
        return result
    }

    func discardFiles() {
        for file in ownedFiles { CubbiMediaFiles.remove(file) }
        ownedFiles.removeAll()
        files = []
    }

    func update(active: Bool) {
        desiredActive = active
        schedule()
    }

    func flip() {
        guard !taking, desiredActive else { return }
        position = position.flipped
        schedule()
    }

    func cycleFlash() { flash = flash.next }

    var flashLabel: String {
        switch flash {
        case .auto: MediaText.text("photos.camera.flashAuto")
        case .on: MediaText.text("photos.camera.flashOn")
        case .off: MediaText.text("photos.camera.flashOff")
        }
    }

    func capture() async -> URL? {
        guard desiredActive, ready, !taking, !Task.isCancelled else { return nil }
        let started = revision
        taking = true
        defer { taking = false }

        do {
            let file = try await controller.capture(flash: flash)
            guard desiredActive, revision == started, !Task.isCancelled else {
                CubbiMediaFiles.remove(file)
                return nil
            }
            CubbiHaptics.press()
            return file
        } catch {
            if desiredActive && started == revision && !Task.isCancelled {
                self.error = MediaText.text("photos.camera.captureFailed")
            }
            return nil
        }
    }

    private func schedule() {
        revision &+= 1
        let current = revision
        let previous = lifecycle
        let targetActive = desiredActive
        let targetPosition = position
        let controller = controller
        ready = false

        lifecycle = Task { [weak self] in
            await previous?.value
            if !targetActive {
                if let self, self.revision != current { return }
                await controller.stop()
                return
            }
            guard let self, self.revision == current else { return }

            do {
                self.error = nil
                self.permissionDenied = false
                try await controller.start(position: targetPosition)
                guard self.revision == current, self.desiredActive else { return }
                self.ready = true
            } catch {
                guard self.revision == current, self.desiredActive else { return }
                if let cameraError = error as? CubbiMediaError,
                   case .cameraPermissionDenied = cameraError {
                    self.permissionDenied = true
                    self.error = MediaText.text("photos.camera.permissionText")
                } else {
                    self.error = MediaText.text("photos.camera.openFailed")
                }
            }
        }
    }
}

struct CubbiCameraCaptureView: View {
    let maxCount: Int
    let hint: String
    let onComplete: ([URL]) -> Void

    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var model = CameraCaptureModel()
    @StateObject private var work = MediaScreenWork()
    @State private var gallerySelection: [PhotosPickerItem] = []
    @State private var importing = false
    @State private var discard = false
    @State private var galleryError = false
    @State private var presented = true

    private var remaining: Int { max(0, maxCount - model.files.count) }

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                Button {
                    if model.files.isEmpty { model.discardFiles(); dismiss() } else { discard = true }
                } label: {
                    Image(systemName: "xmark")
                        .frame(width: 44, height: 44)
                }
                .accessibilityLabel(MediaText.text("photos.camera.close"))
                .disabled(work.running)
                Spacer()
                Button {
                    model.cycleFlash()
                } label: {
                    Label(model.flashLabel, systemImage: "bolt")
                        .font(.subheadline.weight(.semibold))
                        .frame(minHeight: 44)
                }
                .accessibilityLabel(MediaText.text("photos.camera.flash", ["label": model.flashLabel]))
                Button {
                    model.flip()
                } label: {
                    Image(systemName: "arrow.triangle.2.circlepath.camera")
                        .frame(width: 44, height: 44)
                }
                .accessibilityLabel(MediaText.text("photos.camera.flip"))
                .disabled(model.taking || !model.ready)
            }

            ZStack(alignment: .top) {
                CubbiCameraPreview(controller: model.controller)
                    .clipShape(RoundedRectangle(cornerRadius: 24))
                    .accessibilityHidden(true)

                if let error = model.error {
                    VStack(spacing: 12) {
                        Text(error).multilineTextAlignment(.center)
                        if model.permissionDenied {
                            Button(MediaText.text("photos.camera.openSettings")) {
                                if let url = URL(string: UIApplication.openSettingsURLString) {
                                    UIApplication.shared.open(url)
                                }
                            }
                            .buttonStyle(.borderedProminent)
                        }
                    }
                    .padding()
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(CubbiColors.cameraSurface)
                    .clipShape(RoundedRectangle(cornerRadius: 24))
                } else if !model.ready {
                    ProgressView().tint(.white)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                }

                Text(hint)
                    .font(.caption.weight(.semibold))
                    .padding(10)
                    .background(.black.opacity(0.5), in: Capsule())
                    .padding(.top, 12)
            }
            .frame(maxHeight: .infinity)

            if !model.files.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 10) {
                        ForEach(model.files, id: \.self) { photo in
                            ZStack(alignment: .topTrailing) {
                                CubbiLocalMediaImage(url: photo, maxPixelSize: 128)
                                    .frame(width: 66, height: 66)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                                Button {
                                    model.remove(photo)
                                } label: {
                                    Image(systemName: "xmark.circle.fill")
                                        .font(.title3)
                                        .frame(width: 44, height: 44)
                                }
                                .accessibilityLabel(MediaText.text("photos.removePhoto"))
                            }
                        }
                    }
                }
                Text(MediaText.text("photos.countOfMax", ["current": String(model.files.count), "max": String(maxCount)]))
                    .font(.footnote)
            }

            HStack {
                if remaining > 0 {
                    PhotosPicker(
                        selection: $gallerySelection,
                        maxSelectionCount: remaining,
                        selectionBehavior: .ordered,
                        matching: .images
                    ) {
                        Image(systemName: "photo.on.rectangle")
                            .font(.title2)
                            .frame(width: 54, height: 54)
                    }
                    .accessibilityLabel(MediaText.text("photos.camera.gallery"))
                    .disabled(importing || model.taking || work.running)
                } else {
                    Color.clear.frame(width: 54, height: 54)
                }
                Spacer()
                Button {
                    work.start {
                        guard presented, !Task.isCancelled, remaining > 0, !importing else { return }
                        if let photo = await model.capture() {
                            guard presented, !Task.isCancelled, remaining > 0 else {
                                CubbiMediaFiles.remove(photo)
                                return
                            }
                            model.append([photo])
                        }
                    }
                } label: {
                    ZStack {
                        Circle().stroke(.white, lineWidth: 4).frame(width: 76, height: 76)
                        Circle().fill(.white).frame(width: 62, height: 62)
                        if model.taking { ProgressView().tint(.black) }
                    }
                }
                .accessibilityLabel(MediaText.text("photos.camera.shoot"))
                .disabled(!model.ready || remaining == 0 || importing || model.taking || work.running)
                Spacer()
                Button(action: finish) {
                    Image(systemName: "checkmark")
                        .font(.title2.weight(.bold))
                        .frame(width: 54, height: 54)
                        .background(CubbiColors.cameraAccent, in: RoundedRectangle(cornerRadius: 14))
                        .foregroundStyle(.black)
                }
                .accessibilityLabel(MediaText.count("photos.camera.use", model.files.count))
                .disabled(model.files.isEmpty || importing || model.taking || work.running)
            }
            if importing { ProgressView().tint(.white) }
        }
        .padding()
        .foregroundStyle(.white)
        .background(CubbiColors.cameraBackground.ignoresSafeArea())
        .preferredColorScheme(.dark)
        .interactiveDismissDisabled(!model.files.isEmpty || importing || model.taking || work.running)
        .onAppear {
            presented = true
            model.update(active: scenePhase == .active)
        }
        .onChange(of: scenePhase) { phase in
            if phase != .active { work.cancel() }
            model.update(active: phase == .active)
        }
        .onChange(of: gallerySelection) { selection in
            guard !selection.isEmpty, !importing else { return }
            if !work.start({ await importGallery(selection) }) { gallerySelection = [] }
        }
        .onDisappear {
            presented = false
            work.cancel()
            model.update(active: false)
        }
        .confirmationDialog(MediaText.text("photos.discardTitle"), isPresented: $discard) {
            Button(MediaText.text("photos.discard"), role: .destructive) { model.discardFiles(); dismiss() }
            Button(MediaText.text("cancel"), role: .cancel) {}
        } message: { Text(MediaText.text("photos.discardBody")) }
        .alert(MediaText.text("photos.galleryUnavailableTitle"), isPresented: $galleryError) {
            Button("OK", role: .cancel) {}
        } message: { Text(MediaText.text("photos.galleryUnavailableBody")) }
    }

    private func finish() {
        guard presented, !work.running, !model.taking, !importing else { return }
        let selection = model.takeFiles()
        onComplete(selection)
        dismiss()
    }

    private func importGallery(_ items: [PhotosPickerItem]) async {
        guard presented, !Task.isCancelled, !importing else { return }
        importing = true
        defer {
            importing = false
            gallerySelection = []
        }
        do {
            let selected = try await CubbiPhotoPicker.load(items: items, maxCount: remaining)
            guard presented, !Task.isCancelled else {
                for file in selected { CubbiMediaFiles.remove(file) }
                return
            }
            model.append(selected)
        } catch {
            if presented && !Task.isCancelled { galleryError = true }
        }
    }
}
