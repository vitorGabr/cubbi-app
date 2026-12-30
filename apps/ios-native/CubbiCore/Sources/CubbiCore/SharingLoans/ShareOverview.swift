import Foundation

public struct HouseLoanSummary: Equatable, Sendable {
    public let out: Int
    public let overdue: Int

    static func calculate(_ loans: LoanList, share: Share, rooms: [ShareRoom], userID: String) -> Self {
        let allowedRooms: [ShareRoom]
        if share.role == .owner {
            guard share.owner.userId == userID else { return Self(out: 0, overdue: 0) }
            allowedRooms = rooms
        } else {
            guard let member = share.members.first(where: { $0.userId == userID && $0.role.rawValue == share.role.rawValue }) else {
                return Self(out: 0, overdue: 0)
            }
            allowedRooms = rooms.filter { room in
                room.shared && (share.kind == .room || (member.nodeIds.contains(room.nodeId) && room.memberIds.contains(member.id)))
            }
        }
        var activeByID: [String: Loan] = [:]
        for loan in loans.lent + loans.borrowed where loan.status != .returned {
            let path = loan.node.path.last?.id == loan.node.id
                ? loan.node.path
                : loan.node.path + [.init(id: loan.node.id, title: loan.node.title)]
            guard SharingService.permits(nodeId: loan.node.id, path: path, share: share, rooms: allowedRooms) else { continue }
            activeByID[loan.id] = loan
        }
        return Self(out: activeByID.count, overdue: activeByID.values.filter { $0.status == .overdue }.count)
    }
}

public enum ShareOverview {
    public static let activityPreviewLimit = 3
    public static let activityFirstPage = 20
    public static let activityMaximum = 50

    public static func latestOpenRequest(_ requests: [ShareRequest]) -> ShareRequest? {
        requests.filter { $0.status == .open }.max { $0.createdAt < $1.createdAt }
    }

    public static func nextActivityLimit(after requested: Int) -> Int? {
        guard requested < activityMaximum else { return nil }
        return min(activityMaximum, max(activityFirstPage, requested + activityFirstPage))
    }
}

public enum LoanItemDestination: Hashable, Sendable {
    case personal(nodeID: String, rootID: String)
    case shared(shareID: String, nodeID: String)
}
