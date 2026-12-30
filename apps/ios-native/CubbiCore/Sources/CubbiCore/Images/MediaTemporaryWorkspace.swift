import Foundation

public struct MediaTemporaryWorkspace: Sendable {
    public let directory: URL

    public init(parent: URL, processID: UUID, fileManager: FileManager = .default) throws {
        try fileManager.createDirectory(at: parent, withIntermediateDirectories: true)
        let directory = parent.appendingPathComponent(processID.uuidString, isDirectory: true)
        for orphan in try fileManager.contentsOfDirectory(at: parent, includingPropertiesForKeys: nil) where orphan.standardizedFileURL.path != directory.standardizedFileURL.path {
            try fileManager.removeItem(at: orphan)
        }
        try fileManager.createDirectory(at: directory, withIntermediateDirectories: true)
        self.directory = directory
    }

    public func fileURL(fileExtension: String) -> URL {
        let sanitized = fileExtension.filter { $0.isASCII && ($0.isLetter || $0.isNumber) }
        return directory.appendingPathComponent(UUID().uuidString)
            .appendingPathExtension(sanitized.isEmpty ? "img" : sanitized)
    }
}
