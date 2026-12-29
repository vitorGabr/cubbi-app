import Foundation
import MetricKit
import os

final class CubbiMetricCapture: NSObject, MXMetricManagerSubscriber, @unchecked Sendable {
    private static let shared = CubbiMetricCapture()
    private static let logger = Logger(subsystem: "com.ondeta.performance", category: "LocalMetricKit")
    @MainActor private static var registered = false
    private let writer = DispatchQueue(label: "com.ondeta.performance.local-writer", qos: .utility)
    private static let limit = 256 * 1_024
    private static let maxReports = 14
    private static let retention: TimeInterval = 7 * 24 * 60 * 60

    @MainActor static func startIfEnabled() {
        #if !targetEnvironment(simulator)
        guard ProcessInfo.processInfo.arguments.contains("--cubbi-perf-capture"), !registered else { return }
        registered = true
        MXMetricManager.shared.add(shared)
        #endif
    }

    func didReceive(_ payloads: [MXMetricPayload]) {
        let snapshots = payloads.suffix(Self.maxReports).map(Self.summarize)
        guard !snapshots.isEmpty else { return }
        writer.async { Self.persist(snapshots) }
    }

    private struct DurationBucket: Codable, Equatable, Sendable {
        let lowerMilliseconds: Double
        let upperMilliseconds: Double
        let count: Int
    }

    private struct DurationHistogram: Codable, Equatable, Sendable {
        let buckets: [DurationBucket]
        let reportedBucketCount: Int
        let truncated: Bool
    }

    private struct Ratio: Codable, Equatable, Sendable {
        let value: Double
        let systemUnit: String
    }

    private struct Summary: Codable, Equatable, Sendable {
        let reportBegin: Date
        let reportEnd: Date
        let applicationVersion: String
        let mixedApplicationVersions: Bool
        let timeToFirstDraw: DurationHistogram?
        let applicationResumeTime: DurationHistogram?
        let applicationHangTime: DurationHistogram?
        let peakMemoryBytes: Double?
        let averageSuspendedMemoryBytes: Double?
        let scrollHitchRatio: Ratio?
        let animationHitchRatio: Ratio?
    }

    private static func summarize(_ payload: MXMetricPayload) -> Summary {
        let launch = payload.applicationLaunchMetrics
        let animation = payload.animationMetrics
        let memory = payload.memoryMetrics
        let responsiveness = payload.applicationResponsivenessMetrics
        let animationHitch: Ratio?
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            animationHitch = animation.flatMap { ratio($0.hitchTimeRatio) }
        } else {
            animationHitch = nil
        }
        #else
        animationHitch = nil
        #endif
        return Summary(
            reportBegin: payload.timeStampBegin,
            reportEnd: payload.timeStampEnd,
            applicationVersion: String(payload.latestApplicationVersion.prefix(64)),
            mixedApplicationVersions: payload.includesMultipleApplicationVersions,
            timeToFirstDraw: launch.map { histogram($0.histogrammedTimeToFirstDraw) },
            applicationResumeTime: launch.map { histogram($0.histogrammedApplicationResumeTime) },
            applicationHangTime: responsiveness.map { histogram($0.histogrammedApplicationHangTime) },
            peakMemoryBytes: memory.flatMap { finite($0.peakMemoryUsage.converted(to: .bytes).value) },
            averageSuspendedMemoryBytes: memory.flatMap { value in
                value.averageSuspendedMemory.sampleCount > 0
                    ? finite(value.averageSuspendedMemory.averageMeasurement.converted(to: .bytes).value)
                    : nil
            },
            scrollHitchRatio: animation.flatMap { ratio($0.scrollHitchTimeRatio) },
            animationHitchRatio: animationHitch
        )
    }

    private static func histogram(_ input: MXHistogram<UnitDuration>) -> DurationHistogram {
        let enumerator = input.bucketEnumerator
        var buckets: [DurationBucket] = []
        var visited = 0
        while visited < 256, let value = enumerator.nextObject() {
            visited += 1
            guard let bucket = value as? MXHistogramBucket<UnitDuration>, bucket.bucketCount > 0,
                  let lower = finite(bucket.bucketStart.converted(to: .milliseconds).value),
                  let upper = finite(bucket.bucketEnd.converted(to: .milliseconds).value), upper >= lower else { continue }
            buckets.append(.init(lowerMilliseconds: lower, upperMilliseconds: upper, count: bucket.bucketCount))
        }
        return .init(buckets: buckets, reportedBucketCount: input.totalBucketCount, truncated: visited < input.totalBucketCount)
    }

    private static func ratio(_ input: Measurement<Unit>) -> Ratio? {
        guard let value = finite(input.value) else { return nil }
        return .init(value: value, systemUnit: String(input.unit.symbol.prefix(40)))
    }

    private static func finite(_ input: Double) -> Double? {
        input.isFinite && input >= 0 ? input : nil
    }

    private static func persist(_ incoming: [Summary]) {
        do {
            var directory = try FileManager.default.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
                .appendingPathComponent("CubbiPerformance", isDirectory: true)
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                attributes: [.protectionKey: FileProtectionType.complete])
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try directory.setResourceValues(values)
            let file = directory.appendingPathComponent("metrics-v1.json")

            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .iso8601
            var reports: [Summary] = []
            if let bytes = try? file.resourceValues(forKeys: [.fileSizeKey]).fileSize, bytes <= limit,
               let data = try? Data(contentsOf: file), let previous = try? decoder.decode([Summary].self, from: data) {
                reports = previous
            }
            let cutoff = Date().addingTimeInterval(-retention)
            reports.removeAll { $0.reportEnd < cutoff }
            for report in incoming where report.reportEnd >= cutoff && !reports.contains(report) { reports.append(report) }
            reports.sort { $0.reportEnd < $1.reportEnd }
            reports = Array(reports.suffix(maxReports))
            let encoder = JSONEncoder()
            encoder.dateEncodingStrategy = .iso8601
            encoder.outputFormatting = [.sortedKeys]
            var data = try encoder.encode(reports)
            while data.count > limit, !reports.isEmpty {
                reports.removeFirst()
                data = try encoder.encode(reports)
            }
            try data.write(to: file, options: [.atomic, .completeFileProtection])
        } catch {
            logger.warning("Unable to store aggregate performance report locally")
        }
    }
}
