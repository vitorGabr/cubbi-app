import os

public enum CubbiPerformance {
    private static let signposter = OSSignposter(subsystem: "com.ondeta.performance", category: "Inventory")

    public enum Operation: Sendable {
        case launchToCachedHomeReady, localRoots, cachedFolder, cachedDetail, localSearch

        fileprivate var name: StaticString {
            switch self {
            case .launchToCachedHomeReady: "LaunchToCachedHomeReady"
            case .localRoots: "LocalRoots"
            case .cachedFolder: "CachedFolderRead"
            case .cachedDetail: "CachedDetailRead"
            case .localSearch: "LocalSearch"
            }
        }
    }

    public enum Outcome: Sendable {
        case completed, cacheMiss, failed, cancelled, notApplicable
    }

    public enum Event: Sendable {
        case homeLocalDataReady, folderLocalDataReady, detailLocalDataReady, searchLocalDataReady

        fileprivate var name: StaticString {
            switch self {
            case .homeLocalDataReady: "HomeLocalDataReady"
            case .folderLocalDataReady: "FolderLocalDataReady"
            case .detailLocalDataReady: "DetailLocalDataReady"
            case .searchLocalDataReady: "SearchLocalDataReady"
            }
        }
    }

    public struct Interval: Sendable {
        fileprivate let operation: Operation
        fileprivate let state: OSSignpostIntervalState
    }

    public static func begin(_ operation: Operation) -> Interval? {
        guard signposter.isEnabled else { return nil }
        return Interval(operation: operation, state: signposter.beginInterval(operation.name, id: signposter.makeSignpostID()))
    }

    public static func end(_ interval: Interval?, outcome: Outcome) {
        guard let interval else { return }
        let name = interval.operation.name
        switch outcome {
        case .completed: signposter.endInterval(name, interval.state, "completed")
        case .cacheMiss: signposter.endInterval(name, interval.state, "cache_miss")
        case .failed: signposter.endInterval(name, interval.state, "failed")
        case .cancelled: signposter.endInterval(name, interval.state, "cancelled")
        case .notApplicable: signposter.endInterval(name, interval.state, "not_applicable")
        }
    }

    public static func mark(_ event: Event) {
        guard signposter.isEnabled else { return }
        signposter.emitEvent(event.name, id: signposter.makeSignpostID())
    }
}
