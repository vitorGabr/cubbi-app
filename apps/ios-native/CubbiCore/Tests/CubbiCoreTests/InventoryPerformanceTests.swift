import Foundation
import XCTest
@testable import CubbiCore

@MainActor
final class InventoryPerformanceTests: XCTestCase {
    private static let iterations = 30
    private static let warmupIterations = 3

    func testWarmDiskInventoryPerformanceWithTenThousandNodes() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent("cubbi-benchmark-" + UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let store = try NodeStore(accountID: "benchmark-fixture-account", directory: directory)
        let clock = ContinuousClock()
        let ingestStart = clock.now
        let fixture = try await populate(store)
        let ingestMilliseconds = milliseconds(ingestStart.duration(to: clock.now))
        XCTAssertEqual(fixture.nodeCount, 10_000)
        XCTAssertEqual(fixture.folders.count, 90)
        XCTAssertEqual(fixture.details.count, Self.iterations)

        let probe = databaseProbe(directory)
        if let reportedNodes = probe.nodes { XCTAssertEqual(reportedNodes, fixture.nodeCount) }
        print("CUBBI_BENCHMARK fixture nodes=\(fixture.nodeCount) roots=10 folders=90 leaves_per_folder=110 cached_details=\(fixture.details.count) depth=3 disk_sqlite=warm synthetic_data=true ingest_ms=\(format(ingestMilliseconds)) fts_trigram_index=\(probe.fts)")
        print("CUBBI_BENCHMARK environment \(environment())")
        print("CUBBI_BENCHMARK toolchain \(toolchain())")

        let globalRanked = try await store.search("CAFÉ", limit: 100)
        XCTAssertEqual(globalRanked.meta.total, 190)
        XCTAssertEqual(globalRanked.data.count, 100)
        XCTAssertEqual(globalRanked.source, "device")
        XCTAssertTrue(globalRanked.data.prefix(90).allSatisfy { $0.title.contains("Café") })
        XCTAssertTrue(globalRanked.data.suffix(10).allSatisfy { $0.description?.contains("café") == true })

        let propertyPage = try await store.search("cafe", limit: 20, offset: 180)
        XCTAssertEqual(propertyPage.meta.total, 190)
        XCTAssertEqual(propertyPage.data.count, 10)
        XCTAssertEqual(Set(propertyPage.data.map(\.id)), Set(fixture.details.filter { $0.node.parentId?.hasSuffix("-00") == true }.map { $0.node.id }))
        let accented = try await store.search("fé", rootId: fixture.rootIDs[0], limit: 30)
        XCTAssertEqual(accented.meta.total, 19, "Short normalized substring must also match the expected hierarchy")
        let missing = try await store.search("inventario-nao-encontrado-xyz")
        XCTAssertTrue(missing.data.isEmpty)
        XCTAssertEqual(missing.meta.total, 0)

        var globalSearch: [Double] = []
        var scopedSearch: [Double] = []
        var folderRead: [Double] = []
        var detailRead: [Double] = []
        for index in 0..<(Self.warmupIterations + Self.iterations) {
            let rootID = fixture.rootIDs[index % fixture.rootIDs.count]
            let folder = fixture.folders[(index * 13) % fixture.folders.count]
            let expectedDetail = fixture.details[index % fixture.details.count]
            let query = ["cafe", "CAFÉ", "Café"][index % 3]

            let globalStart = clock.now
            let global = try await store.search(query, limit: 20)
            let globalMS = milliseconds(globalStart.duration(to: clock.now))
            XCTAssertEqual(global.meta.total, 190)
            XCTAssertEqual(global.data.count, 20)
            XCTAssertTrue(global.data.allSatisfy { $0.title.contains("Café") })

            let scopedStart = clock.now
            let scoped = try await store.search(query, rootId: rootID, limit: 20)
            let scopedMS = milliseconds(scopedStart.duration(to: clock.now))
            XCTAssertEqual(scoped.meta.total, 19)
            XCTAssertEqual(scoped.data.count, 19)
            XCTAssertTrue(scoped.data.allSatisfy { $0.ancestors.first?.id == rootID })
            XCTAssertTrue(scoped.data.prefix(9).allSatisfy { $0.title.contains("Café") })
            XCTAssertTrue(scoped.data.dropFirst(9).prefix(9).allSatisfy { $0.description?.contains("café") == true })
            XCTAssertEqual(scoped.data.last?.id, fixture.details.first(where: { $0.path.first?.id == rootID && $0.node.parentId?.hasSuffix("-00") == true })?.node.id)

            let folderStart = clock.now
            let children = try await store.children(of: folder.id)
            let folderMS = milliseconds(folderStart.duration(to: clock.now))
            XCTAssertEqual(children.count, 110)
            XCTAssertTrue(children.allSatisfy { $0.parentId == folder.id && $0.ancestors.last?.id == folder.id })

            let detailStart = clock.now
            let detail = try await store.details(for: expectedDetail.node.id)
            let detailMS = milliseconds(detailStart.duration(to: clock.now))
            XCTAssertEqual(detail, expectedDetail)

            if index >= Self.warmupIterations {
                globalSearch.append(globalMS)
                scopedSearch.append(scopedMS)
                folderRead.append(folderMS)
                detailRead.append(detailMS)
            }
        }

        report("global_search_20_results", globalSearch)
        report("scoped_search_19_results", scopedSearch)
        report("cached_folder_110_children", folderRead)
        report("cached_detail", detailRead)
        try await store.invalidate()
    }

    private struct Fixture {
        let nodeCount: Int
        let rootIDs: [String]
        let folders: [NodeListItem]
        let details: [NodeDetails]
    }

    private func populate(_ store: NodeStore) async throws -> Fixture {
        let roots = (0..<10).map { index in
            item(id: "root-\(padded(index))", title: ["Casa", "Escritório", "Garagem", "Quarto", "Despensa"][index % 5] + " \(index)", childrenCount: 9)
        }
        let rootsSaved = try await store.reconcileRoots(roots)
        XCTAssertTrue(rootsSaved)
        var allFolders: [NodeListItem] = []
        var allDetails: [NodeDetails] = []
        var total = roots.count
        let ordinaryTitles = ["Óculos reserva", "Pão de forma", "Lápis azul", "Chá verde", "Carregador USB", "Chave da porta", "Caderno", "Fone sem fio"]
        for root in roots {
            let rootPath = NodePathItem(id: root.id, title: root.title)
            let folders = (0..<9).map { index in
                item(id: root.id + "-folder-" + padded(index), parentId: root.id, title: "Armário \(index) – seção \(index % 3)", childrenCount: 110, ancestors: [rootPath])
            }
            let foldersSaved = try await store.reconcileChildren(folders, parentId: root.id)
            XCTAssertTrue(foldersSaved)
            allFolders.append(contentsOf: folders)
            total += folders.count
            for (folderIndex, folder) in folders.enumerated() {
                let path = [rootPath, NodePathItem(id: folder.id, title: folder.title)]
                let leaves = (0..<110).map { index -> NodeListItem in
                    let title = index == 0 ? "Café orgânico \(root.id)-\(folderIndex)" : ordinaryTitles[index % ordinaryTitles.count] + " \(index)"
                    let description = index == 1 ? "Utensílio para café" : "Objeto de uso diário, grupo \(index % 7)"
                    return item(id: folder.id + "-item-" + padded(index, width: 3), parentId: folder.id, title: title, description: description, ancestors: path)
                }
                let leavesSaved = try await store.reconcileChildren(leaves, parentId: folder.id)
                XCTAssertTrue(leavesSaved)
                total += leaves.count
                if folderIndex < 3 {
                    let leaf = leaves[2]
                    let property = folderIndex == 0 ? "Café" : "Etiqueta de identificação"
                    allDetails.append(NodeDetails(node: leaf.node, path: path + [.init(id: leaf.id, title: leaf.title)], images: [], properties: [.object(["value": .object(["type": .string("text"), "text": .string(property)])])], reminders: [], history: []))
                }
            }
        }
        for detail in allDetails {
            let result = try await store.saveDetails(detail, expectedID: detail.node.id)
            XCTAssertEqual(result, .saved)
        }
        return Fixture(nodeCount: total, rootIDs: roots.map(\.id), folders: allFolders, details: allDetails)
    }

    private func item(id: String, parentId: String? = nil, title: String, description: String? = nil, childrenCount: Int = 0, ancestors: [NodePathItem] = []) -> NodeListItem {
        let updated = "2026-12-29T00:00:00.000Z"
        let metadata: [String: JSONValue] = ["icon": .string(childrenCount > 0 ? "caixa-aberta" : "documentos"), "synthetic": .bool(true)]
        return NodeListItem(node: .init(id: id, parentId: parentId, title: title, description: description, metadata: metadata, childrenCount: childrenCount, sortKey: id, createdAt: updated, updatedAt: updated), thumbnailUrl: nil, ancestors: ancestors)
    }

    private func padded(_ value: Int, width: Int = 2) -> String { String(format: "%0*d", width, value) }

    private func milliseconds(_ duration: Duration) -> Double {
        let value = duration.components
        return Double(value.seconds) * 1_000 + Double(value.attoseconds) / 1_000_000_000_000_000
    }

    private func format(_ value: Double) -> String { String(format: "%.3f", locale: Locale(identifier: "en_US_POSIX"), value) }

    private func report(_ name: String, _ samples: [Double]) {
        XCTAssertEqual(samples.count, Self.iterations)
        XCTAssertTrue(samples.allSatisfy { $0.isFinite && $0 >= 0 })
        let sorted = samples.sorted()
        guard !sorted.isEmpty else { return }
        let middle = sorted.count / 2
        let p50 = sorted.count.isMultiple(of: 2) ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
        let p95 = sorted[max(0, Int(ceil(Double(sorted.count) * 0.95)) - 1)]
        print("CUBBI_BENCHMARK metric=\(name) samples=\(samples.count) warmup=\(Self.warmupIterations) p50_ms=\(format(p50)) p95_ms=\(format(p95)) min_ms=\(format(sorted[0])) max_ms=\(format(sorted[sorted.count - 1])) clock=ContinuousClock includes=actor_hop_and_query_decode excludes=ingest_network_ui no_timing_threshold=true")
    }

    private func environment() -> String {
        let process = ProcessInfo.processInfo
        #if arch(arm64)
        let architecture = "arm64"
        #elseif arch(x86_64)
        let architecture = "x86_64"
        #else
        let architecture = "unknown"
        #endif
        #if DEBUG
        let configuration = "Debug"
        #else
        let configuration = "Release"
        #endif
        #if targetEnvironment(simulator)
        let target = "simulator"
        #elseif os(macOS)
        let target = "macOS-host-not-physical-iPhone"
        #else
        let target = "other"
        #endif
        return "target=\(target) architecture=\(architecture) os=\(process.operatingSystemVersionString) logical_cpus=\(process.processorCount) memory_bytes=\(process.physicalMemory) configuration=\(configuration) runner_os=\(process.environment["RUNNER_OS"] ?? "local") runner_arch=\(process.environment["RUNNER_ARCH"] ?? architecture)"
    }

    private func toolchain() -> String {
        #if os(macOS)
        return commandOutput("/usr/bin/xcrun", arguments: ["swift", "--version"])?.replacingOccurrences(of: "\n", with: " | ") ?? "unavailable; use CI Swift/Xcode version logs"
        #else
        return "unavailable; use CI Swift/Xcode version logs"
        #endif
    }

    private func databaseProbe(_ directory: URL) -> (nodes: Int?, fts: String) {
        #if os(macOS)
        guard let accountDirectory = try? FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil).first(where: { $0.lastPathComponent.hasPrefix("inventory-") }),
              let output = commandOutput("/usr/bin/sqlite3", arguments: ["-readonly", accountDirectory.appendingPathComponent("inventory.sqlite").path, "SELECT COUNT(*) FROM nodes; SELECT CASE WHEN EXISTS (SELECT 1 FROM sqlite_master WHERE name='node_search') THEN 'true' ELSE 'false' END;"]) else { return (nil, "unknown") }
        let lines = output.split(separator: "\n")
        return (lines.first.flatMap { Int($0) }, lines.dropFirst().first.map(String.init) ?? "unknown")
        #else
        return (nil, "unknown")
        #endif
    }

    #if os(macOS)
    private func commandOutput(_ executable: String, arguments: [String]) -> String? {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: executable)
        process.arguments = arguments
        let pipe = Pipe()
        process.standardOutput = pipe
        process.standardError = pipe
        do {
            try process.run()
            process.waitUntilExit()
            guard process.terminationStatus == 0 else { return nil }
            let data = pipe.fileHandleForReading.readDataToEndOfFile()
            return String(data: data, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines)
        } catch { return nil }
    }
    #endif
}
