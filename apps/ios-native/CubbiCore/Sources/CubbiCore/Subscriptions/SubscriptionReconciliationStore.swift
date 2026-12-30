import CryptoKit
import Foundation

public enum SubscriptionReconciliationKind: UInt8, Equatable, Sendable { case purchase = 1, restore = 2 }

public enum SubscriptionReconciliationError: Error, Equatable, Sendable {
    case invalidScope, invalidMarker, unresolvedPurchase
}

public struct SubscriptionReconciliationStore: Sendable {
    private let directory: URL
    private let file: URL

    public init(accountID: String, baseURL: URL, directory: URL? = nil) throws {
        guard !accountID.isEmpty, let scheme = baseURL.scheme?.lowercased(),
              ["https", "http"].contains(scheme),
              let host = baseURL.host?.lowercased(), !host.isEmpty,
              baseURL.user == nil, baseURL.password == nil else { throw SubscriptionReconciliationError.invalidScope }
        let port = baseURL.port ?? (scheme == "https" ? 443 : scheme == "http" ? 80 : 0)
        let origin = "\(scheme)://\(host):\(port)"
        let scope = Data("\(origin.utf8.count):\(origin)\(accountID.utf8.count):\(accountID)".utf8)
        let digest = SHA256.hash(data: scope).map { String(format: "%02x", $0) }.joined()
        let base = try directory ?? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("CubbiSubscriptionReconciliation", isDirectory: true)
        self.directory = base
        file = base.appendingPathComponent(digest + ".pending")
    }

    public func pending() throws -> SubscriptionReconciliationKind? {
        do {
            let attributes = try FileManager.default.attributesOfItem(atPath: file.path)
            guard (attributes[.size] as? NSNumber)?.intValue == 1,
                  (attributes[.type] as? FileAttributeType) == .typeRegular else { throw SubscriptionReconciliationError.invalidMarker }
            let content = try Data(contentsOf: file)
            guard content.count == 1, let raw = content.first, let marker = SubscriptionReconciliationKind(rawValue: raw) else { throw SubscriptionReconciliationError.invalidMarker }
            return marker
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile || error.code == .fileNoSuchFile {
            return nil
        }
    }

    public func beginPurchase() throws {
        guard try pending() == nil else { throw SubscriptionReconciliationError.unresolvedPurchase }
        try write(.purchase)
    }

    public func beginRestore() throws {
        guard try pending() == nil else { return }
        try write(.restore)
    }

    public func recordObservedEntitlement() throws {
        if try pending() != .purchase { try write(.purchase) }
    }

    public func clearCancelledPurchase() throws {
        if try pending() == .purchase { try remove() }
    }

    @discardableResult
    public func reconcile(backendPlan: SubscriptionPlan, storeHasActiveEntitlement: Bool) throws -> Bool {
        guard let marker = try pending() else {
            if storeHasActiveEntitlement && backendPlan != .pro { try recordObservedEntitlement(); return false }
            return true
        }
        if backendPlan == .pro && storeHasActiveEntitlement {
            try remove()
            return true
        }
        if storeHasActiveEntitlement {
            try recordObservedEntitlement()
            return false
        }
        if marker == .restore && backendPlan == .free && !storeHasActiveEntitlement {
            try remove()
            return true
        }
        return false
    }

    private func write(_ kind: SubscriptionReconciliationKind) throws {
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        var protectedDirectory = directory
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try protectedDirectory.setResourceValues(values)
        #if os(iOS)
        try Data([kind.rawValue]).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        #else
        try Data([kind.rawValue]).write(to: file, options: .atomic)
        #endif
    }

    private func remove() throws {
        do { try FileManager.default.removeItem(at: file) }
        catch let error as CocoaError where error.code == .fileReadNoSuchFile || error.code == .fileNoSuchFile {}
    }
}
