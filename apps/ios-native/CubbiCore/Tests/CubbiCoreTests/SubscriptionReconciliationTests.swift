import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class SubscriptionReconciliationTests: XCTestCase {
    func testPendingPurchaseSurvivesRecreationAndRejectsNewPurchase() throws {
        try withDirectory { directory in
            let origin = try XCTUnwrap(URL(string: "https://example.test"))
            let first = try SubscriptionReconciliationStore(accountID: "synthetic-account", baseURL: origin, directory: directory)
            XCTAssertNil(try first.pending())
            try first.beginPurchase()
            let files = try FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)
            XCTAssertEqual(files.count, 1)
            XCTAssertFalse(files[0].lastPathComponent.contains("synthetic-account"))
            XCTAssertEqual(try Data(contentsOf: files[0]), Data([1]))

            let reopened = try SubscriptionReconciliationStore(accountID: "synthetic-account", baseURL: origin, directory: directory)
            XCTAssertEqual(try reopened.pending(), .purchase)
            XCTAssertThrowsError(try reopened.beginPurchase()) { error in
                XCTAssertEqual(error as? SubscriptionReconciliationError, .unresolvedPurchase)
            }
            XCTAssertFalse(try reopened.reconcile(backendPlan: .free, storeHasActiveEntitlement: false), "Pending might still be processing; free/free is not cancellation proof")
            XCTAssertFalse(try reopened.reconcile(backendPlan: .free, storeHasActiveEntitlement: true))
            XCTAssertFalse(try reopened.reconcile(backendPlan: .pro, storeHasActiveEntitlement: false))
            XCTAssertEqual(try reopened.pending(), .purchase)
            XCTAssertTrue(try reopened.reconcile(backendPlan: .pro, storeHasActiveEntitlement: true))
            XCTAssertNil(try reopened.pending())
            XCTAssertTrue(try FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil).isEmpty)
        }
    }

    func testAccountAndOriginIsolationAndCanonicalHTTPSPort() throws {
        try withDirectory { directory in
            let base = try XCTUnwrap(URL(string: "https://example.test"))
            let same = try XCTUnwrap(URL(string: "https://EXAMPLE.test:443/"))
            let other = try XCTUnwrap(URL(string: "https://staging.example.test"))
            let owner = try SubscriptionReconciliationStore(accountID: "owner", baseURL: base, directory: directory)
            try owner.beginPurchase()
            XCTAssertEqual(try SubscriptionReconciliationStore(accountID: "owner", baseURL: same, directory: directory).pending(), .purchase)
            let otherAccount = try SubscriptionReconciliationStore(accountID: "other", baseURL: base, directory: directory)
            let otherOrigin = try SubscriptionReconciliationStore(accountID: "owner", baseURL: other, directory: directory)
            XCTAssertNil(try otherAccount.pending())
            XCTAssertNil(try otherOrigin.pending())
            try otherAccount.beginRestore()
            XCTAssertEqual(try otherAccount.pending(), .restore)
            XCTAssertEqual(try owner.pending(), .purchase)
            XCTAssertNil(try otherOrigin.pending())
            XCTAssertTrue(try otherAccount.reconcile(backendPlan: .free, storeHasActiveEntitlement: false))
            XCTAssertEqual(try owner.pending(), .purchase)
        }
    }

    func testRestoreNeverDowngradesPendingPurchaseAndConfirmedCancellationClears() throws {
        try withDirectory { directory in
            let url = try XCTUnwrap(URL(string: "https://example.test"))
            let store = try SubscriptionReconciliationStore(accountID: "account", baseURL: url, directory: directory)
            try store.beginPurchase()
            try store.beginRestore()
            XCTAssertEqual(try store.pending(), .purchase)
            XCTAssertFalse(try store.reconcile(backendPlan: .free, storeHasActiveEntitlement: false))
            try store.clearCancelledPurchase()
            XCTAssertNil(try store.pending())
            try store.beginRestore()
            try store.clearCancelledPurchase()
            XCTAssertEqual(try store.pending(), .restore)
            XCTAssertTrue(try store.reconcile(backendPlan: .free, storeHasActiveEntitlement: false))
        }
    }

    func testPositiveStoreEntitlementWithoutBackendConfirmationPreservesBlock() throws {
        try withDirectory { directory in
            let url = try XCTUnwrap(URL(string: "https://example.test"))
            let store = try SubscriptionReconciliationStore(accountID: "account", baseURL: url, directory: directory)
            try store.beginRestore()
            XCTAssertFalse(try store.reconcile(backendPlan: .free, storeHasActiveEntitlement: true))
            XCTAssertEqual(try store.pending(), .purchase)
            XCTAssertFalse(try store.reconcile(backendPlan: .free, storeHasActiveEntitlement: false))
            XCTAssertTrue(try store.reconcile(backendPlan: .pro, storeHasActiveEntitlement: true))
            XCTAssertNil(try store.pending())
            XCTAssertFalse(try store.reconcile(backendPlan: .free, storeHasActiveEntitlement: true))
            XCTAssertEqual(try store.pending(), .purchase)
        }
    }

    func testCorruptedMarkerFailsClosedInsteadOfAllowingPurchase() throws {
        try withDirectory { directory in
            let url = try XCTUnwrap(URL(string: "https://example.test"))
            let store = try SubscriptionReconciliationStore(accountID: "account", baseURL: url, directory: directory)
            try store.beginPurchase()
            let file = try XCTUnwrap(FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil).first)
            try Data([99]).write(to: file, options: .atomic)
            XCTAssertThrowsError(try store.pending()) { XCTAssertEqual($0 as? SubscriptionReconciliationError, .invalidMarker) }
            XCTAssertThrowsError(try store.beginPurchase()) { XCTAssertEqual($0 as? SubscriptionReconciliationError, .invalidMarker) }
        }
    }

    func testWriteFailurePreventsPurchaseMarkerFromBeingAcknowledged() throws {
        try withDirectory { directory in
            let invalid = directory.appendingPathComponent("not-a-directory")
            try Data([7]).write(to: invalid)
            let url = try XCTUnwrap(URL(string: "https://example.test"))
            let store = try SubscriptionReconciliationStore(accountID: "account", baseURL: url, directory: invalid)
            XCTAssertThrowsError(try store.beginPurchase(), "Storage failures may not permit StoreKit to begin")
        }
    }

    private func withDirectory(_ work: (URL) throws -> Void) throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent("cubbi-subscription-test-" + UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        try work(directory)
    }
}
