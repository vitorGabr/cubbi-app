import CubbiCore
import SwiftUI
import UIKit

struct ShareLocationView: View {
    let api: APIClient
    let generation: UInt64
    let details: NodeDetails
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @State private var shares: [Share] = []
    @State private var partialRequests: [String: String] = [:]
    @State private var uncertain: Set<String> = []
    @State private var sent: Set<String> = []
    @State private var pending: String?
    @State private var loading = false
    @State private var failed = false
    @State private var includePhoto = false

    private var service: SharingService { .init(api: api, generation: generation) }
    private var place: String { details.path.dropLast().map(\.title).joined(separator: " · ") }
    private var message: String {
        var result = place.isEmpty
            ? CubbiLocalization.text("Encontrei \(details.node.title)!")
            : CubbiLocalization.text("\(details.node.title) está em \(place).")
        if includePhoto, let first = details.images.first, let url = URL(string: first.url), url.scheme == "https" {
            result += "\n" + CubbiLocalization.text("Foto: \(url.absoluteString)")
        }
        return result + "\n" + CubbiLocalization.text("Enviado pelo Cubbi")
    }

    var body: some View {
        NavigationStack {
            List {
                Section("Localização") {
                    Text(details.node.title).font(.headline)
                    Text(place).foregroundStyle(.secondary)
                }
                Section("Enviar para compartilhamento") {
                    if loading { ProgressView() }
                    if failed { Button("Tentar novamente") { Task { await load() } } }
                    if shares.isEmpty && !loading && !failed {
                        Text("Nenhum compartilhamento autorizado").foregroundStyle(.secondary)
                    }
                    ForEach(shares) { share in
                        HStack {
                            Text(share.title)
                            Spacer()
                            if sent.contains(share.id) {
                                Label("Enviado", systemImage: "checkmark").foregroundStyle(CubbiColors.primary)
                            } else if uncertain.contains(share.id) {
                                Text("Verifique as perguntas antes de reenviar").font(.caption).foregroundStyle(.secondary)
                            } else {
                                Button(partialRequests[share.id] == nil ? "Enviar" : "Concluir envio") {
                                    Task { await send(share) }
                                }
                                .buttonStyle(.borderless)
                                .disabled(pending != nil)
                            }
                        }
                    }
                }
                Section("Compartilhar externamente") {
                    if details.images.first != nil {
                        Toggle("Incluir link temporário da foto", isOn: $includePhoto)
                    }
                    Button("Copiar mensagem") { UIPasteboard.general.string = message }
                    WhatsAppShareButton(message: message)
                    ShareLink("Compartilhar", item: message)
                }
            }
            .navigationTitle("Compartilhar local")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() }.disabled(pending != nil) } }
            .interactiveDismissDisabled(pending != nil)
            .task { await load() }
            .refreshable { await load() }
            .onChange(of: scenePhase) { phase in
                if phase == .background { shares = [] }
                if phase == .active { Task { await load() } }
            }
        }
    }

    private func permitted(_ share: Share) async throws -> Bool {
        if share.kind == .room {
            return details.path.contains { $0.id == share.nodeId }
        }
        guard let root = details.path.firstIndex(where: { $0.id == share.nodeId }),
              root + 1 < details.path.count else { return false }
        let roomId = details.path[root + 1].id
        return try await service.rooms(share.id).contains { $0.nodeId == roomId && $0.shared }
    }

    private func load() async {
        guard !loading else { return }
        loading = true
        failed = false
        defer { loading = false }
        do {
            let result = try await service.shares()
            var available: [Share] = []
            for value in result.owned + result.joined {
                if try await permitted(value) { available.append(value) }
            }
            if !Task.isCancelled, scenePhase != .background { shares = available }
        } catch {
            shares = []
            failed = true
        }
    }

    private func send(_ target: Share) async {
        guard pending == nil, !sent.contains(target.id), !uncertain.contains(target.id) else { return }
        pending = target.id
        defer { pending = nil }
        do {
            let freshShare = try await service.share(target.id)
            guard try await permitted(freshShare) else { throw SharingLoanError.forbidden }
            let requestID: String
            if let known = partialRequests[target.id] {
                let previous = try await service.request(shareId: target.id, requestId: known)
                if previous.status == .found {
                    sent.insert(target.id)
                    partialRequests.removeValue(forKey: target.id)
                    return
                }
                requestID = known
            } else {
                uncertain.insert(target.id)
                let created = try await service.createRequest(shareId: target.id, question: details.node.title)
                requestID = created.id
                partialRequests[target.id] = requestID
                uncertain.remove(target.id)
            }
            _ = try await service.resolve(shareId: target.id, requestId: requestID, resolution: .node(details.node.id))
            sent.insert(target.id)
            partialRequests.removeValue(forKey: target.id)
        } catch {
            failed = true
        }
    }
}
