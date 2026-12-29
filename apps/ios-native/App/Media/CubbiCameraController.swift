@preconcurrency import AVFoundation
import Foundation
import SwiftUI
import UIKit

enum CubbiCameraFlash: Sendable {
    case auto
    case on
    case off

    var next: Self {
        switch self {
        case .auto: .on
        case .on: .off
        case .off: .auto
        }
    }

    fileprivate var mode: AVCaptureDevice.FlashMode {
        switch self {
        case .auto: .auto
        case .on: .on
        case .off: .off
        }
    }
}

enum CubbiCameraPosition: Sendable, Equatable {
    case back
    case front

    var flipped: Self { self == .back ? .front : .back }

    fileprivate var devicePosition: AVCaptureDevice.Position {
        self == .back ? .back : .front
    }
}

final class CubbiCameraController: @unchecked Sendable {
    fileprivate let session = AVCaptureSession()
    private let photoOutput = AVCapturePhotoOutput()
    private let queue = DispatchQueue(label: "site.cubbi.camera.session", qos: .userInitiated)
    private var currentInput: AVCaptureDeviceInput?
    private var pendingCaptures: [Int64: CubbiCaptureDelegate] = [:]

    func start(position: CubbiCameraPosition = .back) async throws {
        guard await Self.requestPermission() else {
            throw CubbiMediaError.cameraPermissionDenied
        }
        try Task.checkCancellation()

        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            queue.async {
                do {
                    guard self.pendingCaptures.isEmpty else { throw CubbiMediaError.captureInProgress }
                    try self.configure(position: position)
                    if !self.session.isRunning {
                        self.session.startRunning()
                    }
                    guard self.session.isRunning else { throw CubbiMediaError.cameraUnavailable }
                    continuation.resume()
                } catch {
                    continuation.resume(throwing: error)
                }
            }
        }

        if Task.isCancelled {
            await stop()
            throw CancellationError()
        }
    }

    func stop() async {
        await withCheckedContinuation { (continuation: CheckedContinuation<Void, Never>) in
            queue.async {
                if self.session.isRunning {
                    self.session.stopRunning()
                }
                continuation.resume()
            }
        }
    }

    func capture(flash: CubbiCameraFlash = .auto) async throws -> URL {
        try Task.checkCancellation()
        let file = try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<URL, Error>) in
            queue.async {
                guard self.session.isRunning,
                      let connection = self.photoOutput.connection(with: .video),
                      connection.isEnabled else {
                    continuation.resume(throwing: CubbiMediaError.cameraNotReady)
                    return
                }
                guard self.pendingCaptures.isEmpty else {
                    continuation.resume(throwing: CubbiMediaError.captureInProgress)
                    return
                }

                Self.rotateToPortrait(connection)
                let settings = AVCapturePhotoSettings(format: [AVVideoCodecKey: AVVideoCodecType.jpeg])
                let desiredFlash = flash.mode
                if self.photoOutput.supportedFlashModes.contains(desiredFlash) {
                    settings.flashMode = desiredFlash
                }

                let captureID = settings.uniqueID
                let delegate = CubbiCaptureDelegate { result in
                    self.queue.async {
                        self.pendingCaptures.removeValue(forKey: captureID)
                        continuation.resume(with: result)
                    }
                }
                self.pendingCaptures[captureID] = delegate
                self.photoOutput.capturePhoto(with: settings, delegate: delegate)
            }
        }

        if Task.isCancelled {
            CubbiMediaFiles.remove(file)
            throw CancellationError()
        }
        return file
    }

    private static func requestPermission() async -> Bool {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized: true
        case .notDetermined: await AVCaptureDevice.requestAccess(for: .video)
        default: false
        }
    }

    private func configure(position: CubbiCameraPosition) throws {
        session.beginConfiguration()
        defer { session.commitConfiguration() }

        if session.canSetSessionPreset(.photo) {
            session.sessionPreset = .photo
        }
        if !session.outputs.contains(photoOutput) {
            guard session.canAddOutput(photoOutput) else { throw CubbiMediaError.cameraUnavailable }
            session.addOutput(photoOutput)
        }

        if currentInput?.device.position == position.devicePosition { return }

        guard let device = AVCaptureDevice.default(
            .builtInWideAngleCamera,
            for: .video,
            position: position.devicePosition
        ) else {
            throw CubbiMediaError.cameraUnavailable
        }

        let replacement = try AVCaptureDeviceInput(device: device)
        let previous = currentInput
        if let previous { session.removeInput(previous) }

        guard session.canAddInput(replacement) else {
            if let previous, session.canAddInput(previous) {
                session.addInput(previous)
            } else {
                currentInput = nil
            }
            throw CubbiMediaError.cameraUnavailable
        }

        session.addInput(replacement)
        currentInput = replacement
    }

    fileprivate static func rotateToPortrait(_ connection: AVCaptureConnection) {
        if #available(iOS 17.0, *) {
            if connection.isVideoRotationAngleSupported(90) {
                connection.videoRotationAngle = 90
            }
        } else if connection.isVideoOrientationSupported {
            connection.videoOrientation = .portrait
        }
    }
}

private final class CubbiCaptureDelegate: NSObject, AVCapturePhotoCaptureDelegate, @unchecked Sendable {
    private let completion: @Sendable (Result<URL, Error>) -> Void
    private let lock = NSLock()
    private var processingResult: Result<URL, Error>?

    init(completion: @escaping @Sendable (Result<URL, Error>) -> Void) {
        self.completion = completion
    }

    func photoOutput(
        _ output: AVCapturePhotoOutput,
        didFinishProcessingPhoto photo: AVCapturePhoto,
        error: Error?
    ) {
        let result: Result<URL, Error>
        do {
            if let error { throw error }
            guard let data = photo.fileDataRepresentation() else { throw CubbiMediaError.photoUnavailable }
            let url = try CubbiMediaFiles.temporaryURL(fileExtension: "jpg")
            do {
                try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
                result = .success(url)
            } catch {
                CubbiMediaFiles.remove(url)
                throw error
            }
        } catch {
            result = .failure(error)
        }

        lock.lock()
        processingResult = result
        lock.unlock()
    }

    func photoOutput(
        _ output: AVCapturePhotoOutput,
        didFinishCaptureFor resolvedSettings: AVCaptureResolvedPhotoSettings,
        error: Error?
    ) {
        lock.lock()
        let result = processingResult
        processingResult = nil
        lock.unlock()

        if let error {
            if case .success(let url)? = result { CubbiMediaFiles.remove(url) }
            completion(.failure(error))
        } else {
            completion(result ?? .failure(CubbiMediaError.photoUnavailable))
        }
    }
}

struct CubbiCameraPreview: UIViewRepresentable {
    let controller: CubbiCameraController

    func makeUIView(context: Context) -> CubbiCameraPreviewView {
        let view = CubbiCameraPreviewView()
        view.previewLayer.videoGravity = .resizeAspectFill
        view.previewLayer.session = controller.session
        return view
    }

    func updateUIView(_ uiView: CubbiCameraPreviewView, context: Context) {
        if uiView.previewLayer.session !== controller.session {
            uiView.previewLayer.session = controller.session
        }
        if let connection = uiView.previewLayer.connection {
            CubbiCameraController.rotateToPortrait(connection)
        }
    }
}

final class CubbiCameraPreviewView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }

    var previewLayer: AVCaptureVideoPreviewLayer {
        guard let preview = layer as? AVCaptureVideoPreviewLayer else {
            preconditionFailure("Unexpected camera preview layer")
        }
        return preview
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        if let connection = previewLayer.connection {
            CubbiCameraController.rotateToPortrait(connection)
        }
    }
}
