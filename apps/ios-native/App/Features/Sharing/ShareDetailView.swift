import CubbiCore
import SwiftUI

struct ShareDetailView: View {
    let service: SharingService
    let shareID: String
    let userID: String
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var share: Share?
    @State private var rooms: [ShareRoom] = []
    @State private var invites: [ShareInvite] = []
    @State private var requests: [ShareRequest] = []
    @State private var activity: [ShareActivity] = []
    @State private var houseLoans: HouseLoanSummary?
    @State private var loading = false
    @State private var failed = false
    @State private var confirmExit = false
    @State private var memberToRemove: ShareMember?
    @State private var editingMember: ShareMember?
    @State private var inviteComposer = false
    @State private var requestComposer = false
    @State private var privateRoom: ShareRoom?
    @State private var changing = false
    @State private var revision: UInt64 = 0

    var body: some View {
        List {
            if loading { ProgressView() }
            if failed { Button("Não foi possível carregar. Tentar novamente") { Task { await load() } } }
            if let share {
                Section {
                    Label(shareRoleTitle(share.role), systemImage: "person.crop.circle")
                    Text("\(share.roomsCount) ambientes · \(share.itemsCount) itens")
                    if share.kind == .home {
                        Text(SharingLoansText.text("overview.rooms", ["shared": String(rooms.filter(\.shared).count), "total": String(rooms.count)]))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }
                Section("Pessoas") {
                    VStack(alignment: .leading) {
                        Text(share.owner.name)
                        Text("Proprietário").font(.caption).foregroundStyle(.secondary)
                    }
                    ForEach(share.members) { member in
                        if share.role == .owner {
                            Button { editingMember = member } label: { memberRow(member) }
                                .contextMenu {
                                    Button("Remover", role: .destructive) { memberToRemove = member }
                                }
                                .disabled(changing)
                        } else { memberRow(member) }
                    }
                    if share.role == .owner {
                        Button("Convidar pessoa") { inviteComposer = true }
                        ForEach(invites.filter { $0.state == .pending }) { invite in
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(invite.email ?? invite.code)
                                    Text("Convite pendente").font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Button("Reenviar") { Task { await resend(invite) } }
                                    .buttonStyle(.borderless)
                                    .disabled(changing)
                            }
                        }
                    }
                }
                Section("Ambientes compartilhados") {
                    if share.kind == .room {
                        NavigationLink("Abrir \(share.title)") {
                            SharedNodeView(service: service, shareID: share.id, nodeID: share.nodeId)
                        }
                    }
                    ForEach(rooms.filter(\.shared)) { room in roomRow(room, owner: share.role == .owner) }
                    if share.kind == .home && rooms.filter(\.shared).isEmpty { Text("Nenhum ambiente compartilhado").foregroundStyle(.secondary) }
                }
                if share.role == .owner && share.kind == .home {
                    Section("Ambientes privados") {
                        ForEach(rooms.filter { !$0.shared }) { room in roomRow(room, owner: true) }
                    }
                }
                Section("Perguntas") {
                    if let latest = ShareOverview.latestOpenRequest(requests) {
                        VStack(alignment: .leading, spacing: 6) {
                            Text(SharingLoansText.text("requests.latest")).font(.caption.weight(.semibold)).foregroundStyle(CubbiColors.primary)
                            Text(latest.question).font(.headline)
                            Text(SharingLoansText.text("requests.askedBy", ["name": latest.askedBy.name, "date": shareDate(latest.createdAt)]))
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        NavigationLink {
                            ShareRequestDetailView(service: service, shareID: shareID, requestID: latest.id, focusReply: true)
                        } label: {
                            Label(SharingLoansText.text("requests.iKnow"), systemImage: "bubble.left.fill")
                                .foregroundStyle(CubbiColors.primary)
                        }
                        NavigationLink {
                            ShareRequestDetailView(service: service, shareID: shareID, requestID: latest.id)
                        } label: {
                            Text(SharingLoansText.text(latest.suggestion != nil ? "requests.seeAnswer" : "requests.seeRequest"))
                        }
                    }
                    Button(SharingLoansText.text("requests.ask")) { requestComposer = true }
                    ForEach(requests.filter { $0.id != ShareOverview.latestOpenRequest(requests)?.id }) { request in
                        NavigationLink {
                            ShareRequestDetailView(service: service, shareID: shareID, requestID: request.id)
                        } label: {
                            VStack(alignment: .leading) {
                                Text(request.question).font(.headline)
                                Text(request.status == .open ? "Em aberto" : "Encontrado").font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section(SharingLoansText.text("overview.loans")) {
                    NavigationLink {
                        LoansHomeView(api: session.api, generation: session.generation, repository: session.repository)
                    } label: {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(SharingLoansText.text("overview.loanOpen")).font(.headline)
                            if let houseLoans {
                                Text(SharingLoansText.text("overview.loanCounts", ["out": String(houseLoans.out), "overdue": String(houseLoans.overdue)]))
                                    .font(.caption).foregroundStyle(houseLoans.overdue > 0 ? CubbiColors.warning : CubbiColors.secondaryForeground)
                            } else {
                                Text(SharingLoansText.text("overview.loanUnavailable")).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section(SharingLoansText.text("activity.recent")) {
                    if activity.isEmpty {
                        Text(SharingLoansText.text("activity.none")).foregroundStyle(.secondary)
                    }
                    ForEach(Array(activity.enumerated()), id: \.offset) { _, entry in
                        ShareActivityRow(entry: entry)
                    }
                    NavigationLink(SharingLoansText.text("activity.seeAll")) {
                        ShareActivityFeedView(service: service, shareID: shareID)
                    }
                }
                Section {
                    Button(share.role == .owner ? "Parar de compartilhar" : "Sair do compartilhamento", role: .destructive) { confirmExit = true }
                        .disabled(changing)
                }
            }
        }
        .navigationTitle(share?.title ?? CubbiLocalization.text("Compartilhamento"))
        .onAppear { Task { await load() } }
        .refreshable { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background { revision &+= 1; clear() }
            if phase == .active { Task { await load() } }
        }
        .sheet(isPresented: $inviteComposer, onDismiss: { Task { await load() } }) {
            if let share, share.role == .owner {
                ShareInviteComposer(service: service, share: share, rooms: rooms)
            }
        }
        .sheet(isPresented: $requestComposer, onDismiss: { Task { await load() } }) {
            ShareRequestComposer(service: service, shareID: shareID)
        }
        .sheet(item: $editingMember, onDismiss: { Task { await load() } }) { member in
            if let share, share.role == .owner {
                ShareMemberEditor(service: service, share: share, member: member, rooms: rooms)
            }
        }
        .confirmationDialog("Confirmar remoção?", isPresented: Binding(get: { memberToRemove != nil }, set: { if !$0 { memberToRemove = nil } }), presenting: memberToRemove) { member in
            Button("Remover pessoa", role: .destructive) { Task { await remove(member) } }
        }
        .confirmationDialog("Tornar ambiente privado?", isPresented: Binding(get: { privateRoom != nil }, set: { if !$0 { privateRoom = nil } }), presenting: privateRoom) { room in
            Button("Tornar privado", role: .destructive) { Task { await setRoom(room, shared: false) } }
        } message: { _ in
            Text("Os participantes perderão o acesso a este ambiente.")
        }
        .confirmationDialog(share?.role == .owner ? "Parar de compartilhar?" : "Sair do compartilhamento?", isPresented: $confirmExit) {
            Button("Confirmar", role: .destructive) { Task { await exit() } }
        }
    }

    private func memberRow(_ member: ShareMember) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(member.name)
            Text(member.role == .editor ? "Editor" : "Visualizador").font(.caption).foregroundStyle(.secondary)
            Text("\(member.nodeIds.count) ambientes").font(.caption2).foregroundStyle(.secondary)
        }
    }

    private func roomRow(_ room: ShareRoom, owner: Bool) -> some View {
        HStack {
            NavigationLink {
                SharedNodeView(service: service, shareID: shareID, nodeID: room.nodeId)
            } label: {
                VStack(alignment: .leading) {
                    Text(room.title)
                    Text("\(room.itemsCount) itens").font(.caption).foregroundStyle(.secondary)
                }
            }
            if owner {
                Button {
                    if room.shared { privateRoom = room }
                    else { Task { await setRoom(room, shared: true) } }
                } label: {
                    Image(systemName: room.shared ? "lock.open" : "lock")
                }
                .buttonStyle(.borderless)
                .accessibilityLabel(room.shared ? "Tornar privado" : "Compartilhar ambiente")
                .disabled(changing)
            }
        }
    }

    private func clear() {
        share = nil
        rooms = []
        invites = []
        requests = []
        activity = []
        houseLoans = nil
        loading = false
        inviteComposer = false
        editingMember = nil
        requestComposer = false
    }

    private func load() async {
        guard !changing, !loading else { return }
        revision &+= 1
        let ticket = revision
        loading = true
        failed = false
        defer { if revision == ticket { loading = false } }
        do {
            let fresh = try await service.share(shareID)
            async let roomResult = service.rooms(shareID)
            async let requestResult = service.requests(shareId: shareID)
            async let activityResult = service.activity(shareId: shareID, limit: ShareOverview.activityPreviewLimit)
            async let loanResult: HouseLoanSummary? = try? await service.houseLoanSummary(shareId: shareID)
            let (r, q, a) = try await (roomResult, requestResult, activityResult)
            let loanSummary = await loanResult
            let freshInvites = fresh.role == .owner ? try await service.invites(shareID) : []
            let finalShare = try await service.share(shareID)
            guard finalShare.role == fresh.role, finalShare.members == fresh.members else { throw SharingLoanError.forbidden }
            guard revision == ticket, !Task.isCancelled, scenePhase != .background else { return }
            share = finalShare
            rooms = r
            requests = q
            activity = a
            houseLoans = loanSummary
            invites = freshInvites
        } catch {
            guard revision == ticket else { return }
            clear()
            if !Task.isCancelled { failed = true }
        }
    }

    private func setRoom(_ room: ShareRoom, shared: Bool) async {
        await mutate {
            _ = try await service.setRoom(shareId: shareID, nodeId: room.nodeId, shared: shared)
        }
    }

    private func remove(_ member: ShareMember) async {
        memberToRemove = nil
        await mutate { try await service.removeMember(shareId: shareID, memberId: member.id) }
    }

    private func resend(_ invite: ShareInvite) async {
        await mutate { _ = try await service.resendInvite(shareId: shareID, inviteId: invite.id) }
    }

    private func mutate(_ action: () async throws -> Void) async {
        guard !changing else { return }
        changing = true
        revision &+= 1
        do {
            try await action()
            changing = false
            await load()
        } catch {
            changing = false
            clear()
            failed = true
        }
    }

    private func exit() async {
        guard !changing, let share else { return }
        changing = true
        do {
            if share.role == .owner { try await service.deleteShare(shareID) }
            else if let member = share.members.first(where: { $0.userId == userID }) {
                try await service.removeMember(shareId: shareID, memberId: member.id)
            } else { throw SharingLoanError.forbidden }
            clear()
            dismiss()
        } catch {
            clear()
            failed = true
        }
        changing = false
    }
}

private struct ShareMemberEditor: View {
    let service: SharingService
    let share: Share
    let member: ShareMember
    let rooms: [ShareRoom]
    @Environment(\.dismiss) private var dismiss
    @State private var role: ShareRole
    @State private var selected: Set<String>
    @State private var busy = false
    @State private var failed = false

    init(service: SharingService, share: Share, member: ShareMember, rooms: [ShareRoom]) {
        self.service = service
        self.share = share
        self.member = member
        self.rooms = rooms
        _role = State(initialValue: member.role)
        _selected = State(initialValue: Set(member.nodeIds).intersection(rooms.filter(\.shared).map(\.nodeId)))
    }

    var body: some View {
        NavigationStack {
            Form {
                Picker("Permissão", selection: $role) {
                    Text("Editor").tag(ShareRole.editor)
                    Text("Visualizador").tag(ShareRole.viewer)
                }
                if share.kind == .home {
                    Section("Ambientes visíveis") {
                        ForEach(rooms.filter(\.shared)) { room in
                            Toggle(room.title, isOn: Binding(
                                get: { selected.contains(room.nodeId) },
                                set: { if $0 { selected.insert(room.nodeId) } else { selected.remove(room.nodeId) } }
                            ))
                        }
                    }
                }
                if failed { Text("Não foi possível atualizar a permissão.").foregroundStyle(.red) }
                Button("Salvar") { Task { await save() } }
                    .disabled(busy || (share.kind == .home && selected.isEmpty))
            }
            .navigationTitle(member.name)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } } }
            .interactiveDismissDisabled(busy)
        }
    }

    private func save() async {
        guard !busy else { return }
        busy = true
        failed = false
        defer { busy = false }
        do {
            _ = try await service.updateMember(shareId: share.id, memberId: member.id,
                                               input: .init(role: role, nodeIds: share.kind == .home ? selected.sorted() : nil))
            dismiss()
        } catch { failed = true }
    }
}

func shareDate(_ raw: String) -> String {
    let iso = ISO8601DateFormatter()
    iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    let fractional = iso.date(from: raw)
    iso.formatOptions = [.withInternetDateTime]
    return (fractional ?? iso.date(from: raw))?.formatted(date: .abbreviated, time: .shortened) ?? raw
}

func activityTitle(_ value: ShareActivity) -> String {
    let person = value.actor?.name ?? CubbiLocalization.text("Alguém")
    switch value.kind {
    case .created: return CubbiLocalization.text("\(person) adicionou \(value.node.title)")
    case .moved: return CubbiLocalization.text("\(person) moveu \(value.node.title) para \(value.place?.title ?? "—")")
    case .lent: return CubbiLocalization.text("\(person) emprestou \(value.node.title) para \(value.borrowerName ?? "—")")
    }
}
