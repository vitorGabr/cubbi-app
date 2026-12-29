import Foundation
import XCTest
@testable import CubbiCore

final class RemoteMediaSafetyTests: XCTestCase {
    func testExplicitExpiryAndSignatureUseEarlierDeadline() throws {
        let url = try signedURL(expirySeconds: "600")
        let later = try RemoteImageDeadline.resolve(url: url, explicitExpiry: "2026-12-29T18:11:00Z")
        let earlier = try RemoteImageDeadline.resolve(url: url, explicitExpiry: "2026-12-29T18:03:00Z")
        let at = try XCTUnwrap(InventoryCalendar.instant("2026-12-29T18:03:00Z"))
        XCTAssertEqual(later.date, InventoryCalendar.instant("2026-12-29T18:10:00Z"))
        XCTAssertEqual(earlier.date, at)
        XCTAssertTrue(earlier.permitsDisplay(at: at.addingTimeInterval(-0.1)))
        XCTAssertFalse(earlier.permitsDisplay(at: at))
        XCTAssertFalse(earlier.permitsDisplay(at: at.addingTimeInterval(1)))
    }

    func testInvalidSignedOrExplicitExpiryFailsClosed() throws {
        let invalid = try signedURL(expirySeconds: "0")
        XCTAssertThrowsError(try RemoteImageDeadline.resolve(url: invalid, explicitExpiry: nil))
        XCTAssertThrowsError(try RemoteImageDeadline.resolve(url: invalid, explicitExpiry: "2026-12-29T18:11:00Z"))
        let publicURL = try XCTUnwrap(URL(string: "https://assets.example/image.jpeg"))
        XCTAssertThrowsError(try RemoteImageDeadline.resolve(url: publicURL, explicitExpiry: "invalid"))
        XCTAssertEqual(try RemoteImageDeadline.resolve(url: publicURL, explicitExpiry: nil), .unrestricted)
        let explicit = try RemoteImageDeadline.resolve(url: publicURL, explicitExpiry: "2026-12-29T18:00:00Z")
        XCTAssertEqual(explicit.date, InventoryCalendar.instant("2026-12-29T18:00:00Z"))
    }

    func testWorkspaceRemovesPreviousProcessAndLegacyFilesButPreservesLiveFiles() throws {
        let parent = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: parent) }
        let previous = try MediaTemporaryWorkspace(parent: parent, processID: UUID())
        let obsolete = previous.fileURL(fileExtension: "jpeg")
        try Data([1]).write(to: obsolete)
        let legacy = parent.appendingPathComponent("legacy.jpg")
        try Data([2]).write(to: legacy)

        let process = UUID()
        let current = try MediaTemporaryWorkspace(parent: parent, processID: process)
        XCTAssertFalse(FileManager.default.fileExists(atPath: previous.directory.path))
        XCTAssertFalse(FileManager.default.fileExists(atPath: legacy.path))
        let live = current.fileURL(fileExtension: "./jpeg")
        XCTAssertEqual(live.pathExtension, "jpeg")
        try Data([3]).write(to: live)
        let reopened = try MediaTemporaryWorkspace(parent: parent, processID: process)
        XCTAssertEqual(reopened.directory, current.directory)
        XCTAssertEqual(try Data(contentsOf: live), Data([3]))
        XCTAssertNotEqual(current.fileURL(fileExtension: "jpeg"), live)
    }

    private func signedURL(expirySeconds: String) throws -> URL {
        try XCTUnwrap(URL(string: "https://objects.example/photo?X-Amz-Date=20261229T180000Z&X-Amz-Expires=\(expirySeconds)&X-Amz-Signature=fixture"))
    }
}
