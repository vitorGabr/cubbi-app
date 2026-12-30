import CubbiCore
import SwiftUI

struct SharedNodeView: View {
    let service: SharingService
    let shareID: String
    let nodeID: String
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.dismiss) private var dismiss
    @Environment(\.locale) private var locale
    @EnvironmentObject private var session: NativeSessionFeatures
    @State private var access: SharedNodeAccess?
    @State private var children: [NodeListItem] = []
    @State private var busy = false
    @State private var failed = false
    @State private var revision: UInt64 = 0
    @State private var action: EditAction?
    @State private var confirmDelete = false
    @State private var mutationMessage: String?
    @State private var uncertainDelete = false

    private enum EditAction: String, Identifiable {
        case edit, add, move, photos, catalog, lend
        var id: Self { self }
    }

    var body: some View {
        List {
            if busy { ProgressView() }
            if failed { Button("Acesso indisponível. Tentar novamente") { Task { await load() } } }
            if let mutationMessage { Text(mutationMessage).foregroundStyle(CubbiColors.destructive) }
            if let access {
                Section {
                    if !access.details.images.isEmpty {
                        ScrollView(.horizontal) {
                            HStack(spacing: 12) {
                                ForEach(access.details.images) { photo in
                                    CubbiRemoteImage(url: URL(string: photo.url), maxPixelSize: 640, expiresAt: photo.urlExpiresAt) {
                                        revision &+= 1
                                        self.access = nil
                                        children = []
                                        action = nil
                                        confirmDelete = false
                                        busy = false
                                        failed = true
                                    }
                                        .frame(width: 220, height: 170)
                                        .clipShape(RoundedRectangle(cornerRadius: 16))
                                }
                            }
                        }
                    }
                    Text(access.details.path.map(\.title).joined(separator: " · ")).foregroundStyle(.secondary)
                    Text(shareRoleTitle(access.role)).font(.caption).foregroundStyle(CubbiColors.primary)
                    if let description = access.details.node.description { Text(description) }
                }
                Section("Itens") {
                    if children.isEmpty { Text("Nenhum item").foregroundStyle(.secondary) }
                    ForEach(children) { child in
                        NavigationLink(child.title) {
                            SharedNodeView(service: service, shareID: shareID, nodeID: child.id)
                        }
                    }
                    if access.canEdit {
                        Button("Adicionar item") { action = .add }
                    }
                }
                if access.canModify && !access.isShareRoot && !access.isGrantedRoot {
                    Section {
                        NodePropertiesView(service: service.sharedExtras(for: access), nodeID: nodeID,
                                           initial: access.details.properties, onChanged: reload)
                        NodeRemindersView(service: service.sharedExtras(for: access), nodeID: nodeID,
                                          nodeTitle: access.details.node.title, initial: access.details.reminders, onChanged: reload)
                        SharedLoanStatus(service: service.sharedLoans(for: access), access: access, accountID: session.accountID,
                                         onLend: { action = .lend }, onChanged: reload)
                    }
                } else {
                    readonlyExtras(access)
                }
                if !access.details.history.isEmpty {
                    Section("Histórico") {
                        ForEach(access.details.history) { move in
                            VStack(alignment: .leading, spacing: 4) {
                                Text(move.toParent?.title ?? CubbiLocalization.text("Movido"))
                                Text(shareDate(move.movedAt)).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
        }
        .navigationTitle(access?.details.node.title ?? CubbiLocalization.text("Item compartilhado"))
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                if let access, access.canEdit {
                    Menu {
                        if access.canModify {
                            Button { action = .edit } label: { Label("Editar", systemImage: "pencil") }
                        }
                        Button { action = .add } label: { Label("Adicionar item", systemImage: "plus") }
                        if access.canModify && !access.isShareRoot && !access.isGrantedRoot {
                            if access.moveRootID != nil {
                                Button { action = .move } label: { Label("Mover", systemImage: "mappin") }
                            }
                            Button { action = .photos } label: { Label("Gerenciar fotos", systemImage: "photo.on.rectangle") }
                            Button { action = .catalog } label: { Label("Catalogar por foto", systemImage: "camera") }
                            Button { action = .lend } label: { Label("Emprestar", systemImage: "person") }
                        }
                        if access.canDelete && !uncertainDelete {
                            Button(role: .destructive) { confirmDelete = true } label: { Label("Excluir", systemImage: "trash") }
                        }
                    } label: { Image(systemName: "ellipsis.circle") }
                    .disabled(busy)
                    .accessibilityLabel("Ações")
                }
            }
        }
        .sheet(item: $action, onDismiss: reload) { current in
            if let access {
                switch current {
                case .edit:
                    SharedNodeEditor(service: service, access: access, creating: false)
                case .add:
                    SharedNodeEditor(service: service, access: access, creating: true)
                case .move:
                    SharedMovePicker(service: service, access: access)
                case .photos:
                    InventoryMediaPaywallHost(reason: .photos) { paywall in
                        NodePhotoManagerView(nodeID: nodeID, title: access.details.node.title,
                                             media: service.sharedMedia(for: access),
                                             imagesPerNode: session.planAccess.imagesPerNode,
                                             isPremium: session.planAccess.isPremium,
                                             onChanged: {}, onPaywall: { paywall.wrappedValue = true })
                    }
                case .catalog:
                    InventoryMediaPaywallHost(reason: .items) { paywall in
                        PhotoCatalogView(placeID: nodeID, placeTitle: access.details.node.title,
                                         placeParentID: access.details.node.parentId, media: service.sharedMedia(for: access),
                                         remainingNodeSlots: nil, onChanged: {}, onPaywall: { paywall.wrappedValue = true })
                    }
                case .lend:
                    NavigationStack {
                        LendItemView(api: session.api, generation: session.generation, node: access.details.node,
                                     scopedService: service.sharedLoans(for: access))
                    }
                }
            }
        }
        .confirmationDialog("Excluir este item?", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("Excluir", role: .destructive) { Task { await delete() } }
            Button("Cancelar", role: .cancel) {}
        } message: { Text("Esta ação também afeta as pessoas com acesso ao compartilhamento.") }
        .task { await load() }
        .refreshable { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background {
                revision &+= 1
                access = nil
                children = []
                action = nil
                confirmDelete = false
            }
            if phase == .active { reload() }
        }
    }

    @ViewBuilder private func readonlyExtras(_ value: SharedNodeAccess) -> some View {
        let properties = value.details.properties.compactMap { try? NodeProperty(json: $0) }.filter { $0.nodeId == nodeID }
        if !properties.isEmpty {
            Section("Detalhes") {
                ForEach(properties) { property in
                    LabeledContent(PropertyPresentation.label(property.draft), value: PropertyPresentation.value(property.draft, locale: locale))
                }
            }
        }
        let reminders = value.details.reminders.compactMap { try? NodeReminder(json: $0) }.filter { $0.nodeId == nodeID && $0.status == .active }
        if !reminders.isEmpty {
            Section("Lembretes") {
                ForEach(reminders) { reminder in
                    VStack(alignment: .leading) {
                        Text(ReminderPresentation.label(reminder.kind))
                        Text(ReminderPresentation.date(reminder.triggerAt, locale: locale)).font(.caption).foregroundStyle(.secondary)
                    }
                }
            }
        }
    }

    private func reload() { Task { await load() } }

    private func load() async {
        revision &+= 1
        let ticket = revision
        access = nil
        children = []
        busy = true
        failed = false
        defer { if ticket == revision { busy = false } }
        do {
            let fresh = try await service.sharedNodeAccess(shareId: shareID, nodeId: nodeID)
            let items = try await service.sharedChildren(shareId: shareID, parent: fresh.details)
            try await service.validate(fresh, editing: false)
            guard ticket == revision, !Task.isCancelled, scenePhase != .background else { return }
            access = fresh
            children = items
        } catch {
            guard ticket == revision else { return }
            access = nil
            children = []
            action = nil
            if !Task.isCancelled { failed = true }
        }
    }

    private func delete() async {
        guard !busy, !uncertainDelete, let access, access.canDelete else { return }
        busy = true
        mutationMessage = nil
        defer { busy = false }
        do {
            try await service.deleteSharedNode(access)
            dismiss()
        } catch {
            uncertainDelete = (error as? SharingLoanError) == .reconciliationRequired
            mutationMessage = uncertainDelete ? CubbiLocalization.text("Não foi possível confirmar a exclusão. Atualize antes de continuar.") : CubbiLocalization.text("Não foi possível excluir o item.")
            await load()
        }
    }
}

private struct SharedNodeEditor: View {
    let service: SharingService
    let access: SharedNodeAccess
    let creating: Bool
    @Environment(\.dismiss) private var dismiss
    @State private var title: String
    @State private var description: String
    @State private var busy = false
    @State private var failed = false
    @State private var uncertain = false

    init(service: SharingService, access: SharedNodeAccess, creating: Bool) {
        self.service = service
        self.access = access
        self.creating = creating
        _title = State(initialValue: creating ? "" : access.details.node.title)
        _description = State(initialValue: creating ? "" : access.details.node.description ?? "")
    }

    var body: some View {
        NavigationStack {
            Form {
                TextField("Nome", text: $title)
                TextField("Descrição", text: $description, axis: .vertical)
                    .lineLimit(3...8)
                if uncertain {
                    Text("Não foi possível confirmar a alteração. Feche e confira o item antes de tentar novamente.").foregroundStyle(.secondary)
                } else if failed {
                    Text("Não foi possível salvar. Atualize o item e tente novamente.").foregroundStyle(CubbiColors.destructive)
                }
                Button("Salvar") { Task { await save() } }
                    .disabled(busy || failed || uncertain || title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || title.utf16.count > 200 || description.utf16.count > 2_000)
                if busy { ProgressView() }
            }
            .navigationTitle(creating ? CubbiLocalization.text("Adicionar item") : CubbiLocalization.text("Editar"))
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() }.disabled(busy) } }
            .interactiveDismissDisabled(busy)
        }
    }

    private func save() async {
        guard !busy, !uncertain, !failed else { return }
        busy = true
        defer { busy = false }
        do {
            if creating { _ = try await service.createSharedChild(parent: access, title: title, description: description) }
            else { _ = try await service.updateSharedNode(access, title: title, description: description) }
            CubbiHaptics.success()
            dismiss()
        } catch {
            uncertain = (error as? SharingLoanError) == .reconciliationRequired
            failed = !uncertain
        }
    }
}

private struct SharedMovePicker: View {
    let service: SharingService
    let access: SharedNodeAccess
    @Environment(\.dismiss) private var dismiss
    @State private var trail: [String] = []
    @State private var target: SharedNodeAccess?
    @State private var children: [NodeListItem] = []
    @State private var busy = false
    @State private var failed = false
    @State private var uncertain = false

    var body: some View {
        NavigationStack {
            List {
                if busy { ProgressView() }
                if failed { Text("Não foi possível confirmar o local. Feche e atualize o item.").foregroundStyle(.secondary) }
                if uncertain { Text("Não foi possível confirmar a movimentação. Confira o item antes de continuar.").foregroundStyle(.secondary) }
                if let target {
                    if target.details.node.id != access.details.node.parentId {
                        Button("Mover para \(target.details.node.title)") { Task { await move(target.details.node.id) } }
                            .disabled(busy || uncertain || failed)
                    }
                    if trail.count > 1 {
                        Button("Voltar") { _ = trail.popLast(); Task { await load() } }.disabled(busy || uncertain)
                    }
                    ForEach(children.filter { $0.id != access.details.node.id }) { child in
                        Button(child.title) { trail.append(child.id); Task { await load() } }.disabled(busy || uncertain)
                    }
                }
            }
            .navigationTitle("Mover item")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() }.disabled(busy) } }
            .task {
                guard let rootID = access.moveRootID else { failed = true; return }
                trail = [rootID]
                await load()
            }
            .interactiveDismissDisabled(busy)
        }
    }

    private func load() async {
        guard !busy, !uncertain, let id = trail.last else { return }
        busy = true
        target = nil
        children = []
        defer { busy = false }
        do {
            try await service.validate(access, editing: true, modifyingNode: true)
            let candidate = try await service.sharedNodeAccess(shareId: access.shareID, nodeId: id)
            guard candidate.canEdit, !candidate.details.path.contains(where: { $0.id == access.details.node.id }) else {
                throw SharingLoanError.forbidden
            }
            children = try await service.sharedChildren(shareId: access.shareID, parent: candidate.details)
            target = candidate
        } catch { target = nil; children = []; failed = true }
    }

    private func move(_ id: String) async {
        guard !busy, !failed, !uncertain else { return }
        busy = true
        defer { busy = false }
        do { _ = try await service.moveSharedNode(access, to: id); dismiss() }
        catch {
            uncertain = (error as? SharingLoanError) == .reconciliationRequired
            failed = !uncertain
        }
    }
}

private struct SharedLoanStatus: View {
    let service: LoansService
    let access: SharedNodeAccess
    let accountID: String
    let onLend: () -> Void
    let onChanged: () -> Void
    @State private var loan: Loan?
    @State private var busy = false
    @State private var failed = false
    @State private var confirm = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Empréstimos").font(.headline)
            if busy { ProgressView() }
            if failed { Button("Consultar empréstimo") { Task { await load() } } }
            if let loan {
                Text(loan.lentBy.userId == accountID ? "Emprestado para \(loan.borrower.name)" : "Emprestado por \(loan.lentBy.name)")
                if let date = loan.dueOn { Text("Devolução: \(loanDate(date))").font(.caption) }
                if loan.lentBy.userId == accountID {
                    Button("Marcar devolvido") { confirm = true }.disabled(busy)
                }
            } else if !busy && !failed {
                Button("Emprestar item", action: onLend)
            }
        }
        .task { await load() }
        .confirmationDialog("Marcar como devolvido?", isPresented: $confirm) {
            Button("Marcar devolvido") { Task { await markReturned() } }
        }
    }
    private func load() async {
        guard !busy else { return }
        busy = true
        failed = false
        loan = nil
        defer { busy = false }
        do { loan = try await service.activeLoan(nodeId: access.details.node.id) }
        catch { failed = true }
    }
    private func markReturned() async {
        guard !busy, let loan else { return }
        busy = true
        defer { busy = false }
        do { _ = try await service.returnLoan(loan.id); onChanged() }
        catch { self.loan = nil; failed = true }
    }
}
