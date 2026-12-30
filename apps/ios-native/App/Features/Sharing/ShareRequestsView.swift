import CubbiCore
import SwiftUI

struct ShareRequestComposer: View {
    let service: SharingService
    let shareID: String
    @Environment(\.dismiss) private var dismiss
    @State private var question = ""
    @State private var busy = false
    @State private var failed = false
    @State private var uncertain = false

    var body: some View {
        NavigationStack {
            Form {
                TextField("O que você está procurando?", text: $question, axis: .vertical)
                    .lineLimit(3...6)
                    .disabled(uncertain)
                Text("\(question.utf16.count)/200").font(.caption).foregroundStyle(.secondary)
                if uncertain {
                    Text("Não foi possível confirmar se a pergunta foi enviada. Confira as perguntas antes de qualquer novo envio.").foregroundStyle(.secondary)
                    Button("Conferir perguntas") { Task {
                        do { _ = try await service.requests(shareId: shareID); dismiss() }
                        catch { failed = true }
                    }}
                }
                if failed { Text("Não foi possível enviar.").foregroundStyle(.red) }
                Button("Perguntar") { Task { await send() } }
                    .disabled(busy || uncertain || question.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || question.utf16.count > 200)
            }
            .navigationTitle("Perguntar")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() }.disabled(busy) } }
            .interactiveDismissDisabled(busy)
        }
    }
    private func send() async {
        guard !busy, !uncertain else { return }
        busy = true
        defer { busy = false }
        do { _ = try await service.createRequest(shareId: shareID, question: question); dismiss() }
        catch {
            uncertain = (error as? SharingLoanError) == .reconciliationRequired
            failed = !uncertain
        }
    }
}

struct ShareRequestDetailView: View {
    let service: SharingService
    let shareID: String
    let requestID: String
    let focusReply: Bool

    init(service: SharingService, shareID: String, requestID: String, focusReply: Bool = false) {
        self.service = service
        self.shareID = shareID
        self.requestID = requestID
        self.focusReply = focusReply
    }

    @FocusState private var replyFocused: Bool
    @State private var focusApplied = false
    @Environment(\.scenePhase) private var scenePhase
    @State private var request: ShareRequest?
    @State private var reply = ""
    @State private var busy = false
    @State private var failed = false
    @State private var selectLocation = false
    @State private var uncertainReply = false
    @State private var uncertainResolution = false
    @State private var revision: UInt64 = 0

    var body: some View {
        List {
            if busy { ProgressView() }
            if failed { Button("Tentar novamente") { Task { await load() } } }
            if uncertainReply || uncertainResolution {
                Text("Não foi possível confirmar a última alteração. Atualize a pergunta e confira o estado; o envio não será repetido automaticamente.")
                    .foregroundStyle(.secondary)
                Button("Conferir pergunta") { Task { await load() } }.disabled(busy)
            }
            if let request {
                Section("Pergunta") {
                    Text(request.question).font(.headline)
                    Text("\(request.askedBy.name) · \(shareDate(request.createdAt))").font(.caption).foregroundStyle(.secondary)
                    Text(request.status == .found ? "Encontrado" : "Em aberto")
                }
                if let suggestion = request.suggestion {
                    Section("Sugestão da Bibi") { location(suggestion) }
                }
                if let found = request.found {
                    Section("Local encontrado") { location(found) }
                }
                Section("Respostas") {
                    ForEach(request.replies) { message in
                        VStack(alignment: .leading, spacing: 6) {
                            Text("\(message.author.name) · \(shareDate(message.createdAt))").font(.caption).foregroundStyle(.secondary)
                            Text(message.body)
                        }
                    }
                    if request.status == .open {
                        TextField("Escreva uma resposta", text: $reply, axis: .vertical)
                            .focused($replyFocused)
                            .disabled(uncertainReply)
                        Text("\(reply.utf16.count)/1000").font(.caption).foregroundStyle(.secondary)
                        Button("Enviar resposta") { Task { await send() } }
                            .disabled(busy || uncertainReply || reply.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || reply.utf16.count > 1_000)
                    }
                }
                if request.status == .open {
                    Section {
                        if request.suggestion != nil {
                            Button("Confirmar sugestão") { Task { await resolve(.suggestion) } }.disabled(busy || uncertainResolution)
                        }
                        Button("Selecionar local") { selectLocation = true }.disabled(busy || uncertainResolution)
                        Button("Marcar encontrado sem local") { Task { await resolve(.withoutLocation) } }.disabled(busy || uncertainResolution)
                    }
                }
            }
        }
        .navigationTitle("Pergunta")
        .task { await load() }
        .task(id: request?.id) {
            if focusReply && !focusApplied && request?.status == .open && !uncertainReply {
                await Task.yield()
                guard !Task.isCancelled, request?.status == .open else { return }
                focusApplied = true
                replyFocused = true
            }
        }
        .refreshable { await load() }
        .onChange(of: scenePhase) { phase in
            if phase == .background { revision &+= 1; request = nil; selectLocation = false; replyFocused = false }
            if phase == .active { Task { await load() } }
        }
        .sheet(isPresented: $selectLocation) {
            SharedLocationPicker(service: service, shareID: shareID) { id in
                selectLocation = false
                Task { await resolve(.node(id)) }
            }
        }
    }

    private func location(_ value: ShareNodeLocation) -> some View {
        NavigationLink {
            SharedNodeView(service: service, shareID: shareID, nodeID: value.id)
        } label: {
            VStack(alignment: .leading) {
                Text(value.title)
                Text(value.path.map(\.title).joined(separator: " · ")).font(.caption).foregroundStyle(.secondary)
            }
        }
    }

    private func load() async {
        revision &+= 1
        let ticket = revision
        busy = true
        failed = false
        request = nil
        defer { if revision == ticket { busy = false } }
        do {
            let current = try await service.request(shareId: shareID, requestId: requestID)
            guard revision == ticket, !Task.isCancelled, scenePhase != .background else { return }
            request = current
            if current.status == .found { uncertainResolution = false }
        } catch { if revision == ticket { failed = true } }
    }
    private func send() async {
        guard !busy, !uncertainReply else { return }
        busy = true
        do {
            _ = try await service.reply(shareId: shareID, requestId: requestID, body: reply)
            reply = ""
            if scenePhase != .background { await load() }
        } catch {
            uncertainReply = (error as? SharingLoanError) == .reconciliationRequired
            request = nil
            failed = true
        }
        busy = false
    }
    private func resolve(_ resolution: ShareResolution) async {
        guard !busy, !uncertainResolution else { return }
        busy = true
        do {
            _ = try await service.resolve(shareId: shareID, requestId: requestID, resolution: resolution)
            if scenePhase != .background { await load() }
        } catch {
            uncertainResolution = (error as? SharingLoanError) == .reconciliationRequired
            request = nil
            failed = true
        }
        busy = false
    }
}

private struct SharedLocationPicker: View {
    let service: SharingService
    let shareID: String
    let select: (String) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var nodes: [NodeListItem] = []
    @State private var roots: [ShareRoom] = []
    @State private var roomShare: Share?
    @State private var parent: NodeDetails?
    @State private var trail: [String] = []
    @State private var busy = false
    @State private var failed = false

    var body: some View {
        NavigationStack {
            List {
                if busy { ProgressView() }
                if failed { Button("Tentar novamente") { Task { await reload() } } }
                if let parent {
                    Button("Selecionar \(parent.node.title)") { select(parent.node.id) }
                    Button("Voltar") { Task {
                        _ = trail.popLast()
                        await reload()
                    }}
                    ForEach(nodes) { child in
                        Button(child.title) { Task { trail.append(child.id); await reload() } }
                    }
                } else {
                    if let roomShare {
                        Button(roomShare.title) { Task { trail.append(roomShare.nodeId); await reload() } }
                    }
                    ForEach(roots) { room in
                        Button(room.title) { Task { trail.append(room.nodeId); await reload() } }
                    }
                }
            }
            .disabled(busy)
            .navigationTitle("Selecionar local")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancelar") { dismiss() } } }
            .task { await reload() }
        }
    }

    private func reload() async {
        guard !busy else { return }
        busy = true
        failed = false
        parent = nil
        nodes = []
        roots = []
        roomShare = nil
        defer { busy = false }
        do {
            if let id = trail.last {
                let detail = try await service.sharedNodeDetails(shareId: shareID, nodeId: id)
                nodes = try await service.sharedChildren(shareId: shareID, parent: detail)
                parent = detail
            } else {
                let share = try await service.share(shareID)
                if share.kind == .room { roomShare = share }
                else { roots = try await service.rooms(shareID).filter(\.shared) }
            }
        } catch { failed = true }
    }
}
