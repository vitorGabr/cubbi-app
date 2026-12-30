import Foundation

public struct BoundedPrivateImageMemory<Value: Sendable>: Sendable {
    private struct Entry: Sendable {
        let value: Value
        let cost: Int
        var used: UInt64
    }

    public let scope: PrivateInventoryImageScope
    public let maximumBytes: Int
    public let maximumEntries: Int
    private var entries: [PrivateInventoryImageKey: Entry] = [:]
    private var clock: UInt64 = 0
    private var invalidated = false
    public private(set) var totalBytes = 0

    public init(scope: PrivateInventoryImageScope, maximumBytes: Int = 16 * 1_024 * 1_024, maximumEntries: Int = 64) {
        self.scope = scope
        self.maximumBytes = max(0, maximumBytes)
        self.maximumEntries = max(0, maximumEntries)
    }

    public var count: Int { entries.count }

    public mutating func value(for key: PrivateInventoryImageKey) -> Value? {
        guard !invalidated, key.scope == scope, var entry = entries[key] else { return nil }
        clock &+= 1
        entry.used = clock
        entries[key] = entry
        return entry.value
    }

    @discardableResult
    public mutating func insert(_ value: Value, for key: PrivateInventoryImageKey, cost: Int) -> Bool {
        guard !invalidated, key.scope == scope, cost > 0, cost <= maximumBytes,
              maximumEntries > 0 else { return false }
        remove(key)
        while entries.count >= maximumEntries || totalBytes > maximumBytes - cost {
            guard let oldest = entries.min(by: { $0.value.used < $1.value.used })?.key else { return false }
            remove(oldest)
        }
        clock &+= 1
        entries[key] = Entry(value: value, cost: cost, used: clock)
        totalBytes += cost
        return true
    }

    public mutating func remove(_ key: PrivateInventoryImageKey) {
        if let entry = entries.removeValue(forKey: key) { totalBytes -= entry.cost }
    }

    public mutating func remove(nodeID: String) {
        for key in Array(entries.keys) where key.nodeID == nodeID { remove(key) }
    }

    public mutating func clear() {
        entries.removeAll()
        totalBytes = 0
    }

    public mutating func invalidate() {
        invalidated = true
        clear()
    }
}
