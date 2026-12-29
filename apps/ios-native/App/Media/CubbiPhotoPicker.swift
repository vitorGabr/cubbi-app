import CoreTransferable
import Foundation
import PhotosUI
import SwiftUI
import UniformTypeIdentifiers

struct CubbiPickedImage: Transferable, Sendable {
    let fileURL: URL

    static var transferRepresentation: some TransferRepresentation {
        FileRepresentation(
            contentType: .image,
            exporting: { SentTransferredFile($0.fileURL) },
            importing: { received in
                CubbiPickedImage(fileURL: try CubbiMediaFiles.copyToTemporary(received.file))
            }
        )
    }
}

@MainActor
enum CubbiPhotoPicker {
    static func load(items: [PhotosPickerItem], maxCount: Int) async throws -> [URL] {
        guard maxCount > 0 else { return [] }

        var files: [URL] = []
        do {
            for item in items.prefix(maxCount) {
                try Task.checkCancellation()
                guard let image = try await item.loadTransferable(type: CubbiPickedImage.self) else {
                    throw CubbiMediaError.photoUnavailable
                }
                files.append(image.fileURL)
            }
            try Task.checkCancellation()
            return files
        } catch {
            for file in files {
                CubbiMediaFiles.remove(file)
            }
            throw error
        }
    }
}
