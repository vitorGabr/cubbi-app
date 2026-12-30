import CubbiCore

@MainActor
enum CubbiLaunchPerformance {
    private static var started = false
    private static var finished = false
    private static var interval: CubbiPerformance.Interval?

    static func startOnce() {
        guard !started else { return }
        started = true
        interval = CubbiPerformance.begin(.launchToCachedHomeReady)
    }

    static func finish(_ outcome: CubbiPerformance.Outcome) {
        guard started, !finished else { return }
        finished = true
        let measured = interval
        interval = nil
        CubbiPerformance.end(measured, outcome: outcome)
    }
}
