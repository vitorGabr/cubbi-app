import CubbiCore
import SwiftUI

struct ShareActivityFeedView: View {
    let service: SharingService
    let shareID: String
    @Environment(\.scenePhase) private var scenePhase
    @State private var entries: [ShareActivity] = []
    @State private var requestedLimit = ShareOverview.activityFirstPage
    @State private var loading = false
    @State private var failed = false
    @State private var revision: UInt64 = 0

    var body: some View {
        List {
            if loading { ProgressView() }
            if failed {
                Button(SharingLoansText.text("activity.retry")) { Task { await load() } }
            } else if !loading {
                if entries.isEmpty { Text(SharingLoansText.text("activity.none")).foregroundStyle(.secondary) }
                ForEach(Array(entries.enumerated()), id: \.offset) { _, entry in
                    ShareActivityRow(entry: entry)
                }
                if let next = ShareOverview.nextActivityLimit(after: requestedLimit) {
                    Button(SharingLoansText.text("activity.more")) {
                        requestedLimit = next
                        Task { await load() }
                    }
                } else {
                    Text(SharingLoansText.text("activity.limit")).font(.caption).foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle(SharingLoansText.text("activity.title"))
        .task { await load() }
        .refreshable { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background {
                revision &+= 1
                entries = []
                loading = false
            }
            if phase == .active { Task { await load() } }
        }
    }

    private func load() async {
        guard !loading else { return }
        revision &+= 1
        let ticket = revision
        let limit = requestedLimit
        loading = true
        failed = false
        entries = []
        defer { if ticket == revision { loading = false } }
        do {
            let result = try await service.activity(shareId: shareID, limit: limit)
            guard ticket == revision, !Task.isCancelled, scenePhase != .background else { return }
            // API exposes only a limit, no offset or cursor. This is a fresh authorized prefix.
            entries = result
        } catch {
            guard ticket == revision else { return }
            entries = []
            if !Task.isCancelled { failed = true }
        }
    }
}

struct ShareActivityRow: View {
    let entry: ShareActivity
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(activityTitle(entry))
            Text(shareDate(entry.at)).font(.caption).foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
    }
}
