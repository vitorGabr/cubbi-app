import CubbiCore
import CoreImage.CIFilterBuiltins
import SwiftUI
import UIKit

struct ShareInviteComposer: View {
    let service: SharingService
    let share: Share
    let rooms: [ShareRoom]
    @Environment(\.dismiss) private var dismiss
    @State private var role: ShareRole = .editor
    @State private var selected: Set<String>
    @State private var byEmail = false
    @State private var email = ""
    @State private var generated: ShareInvite?
    @State private var busy = false
    @State private var failed = false
    @State private var showQR = false
    @State private var uncertain = false
    @State private var reviewedInvites: [ShareInvite] = []

    init(service: SharingService, share: Share, rooms: [ShareRoom]) {
        self.service = service
        self.share = share
        self.rooms = rooms
        self._selected = State(initialValue: Set(rooms.filter(\.shared).map(\.nodeId)))
    }

    var body: some View {
        NavigationStack {
            Form {
                Picker("Tipo de convite", selection: $byEmail) {
                    Text("Link").tag(false)
                    Text("E-mail").tag(true)
                }
                .pickerStyle(.segmented)
                Section("Permissão") {
                    Picker("Acesso", selection: $role) {
                        Text("Editor").tag(ShareRole.editor)
                        Text("Visualizador").tag(ShareRole.viewer)
                    }
                }
                if share.kind == .home {
                    Section("Ambientes") {
                        ForEach(rooms.filter(\.shared)) { room in
                            Toggle(room.title, isOn: Binding(get: { selected.contains(room.nodeId) }, set: {
                                if $0 { selected.insert(room.nodeId) } else { selected.remove(room.nodeId) }
                            }))
                        }
                    }
                }
                if byEmail {
                    TextField("E-mail", text: $email)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                }
                if failed { Text("Não foi possível criar o convite.").foregroundStyle(.red) }
                if uncertain {
                    Section("Envio não confirmado") {
                        Text("Confira os convites antes de tentar qualquer novo envio.").foregroundStyle(.secondary)
                        Button("Recarregar convites") { Task { await reconcile() } }.disabled(busy)
                        ForEach(reviewedInvites) { invite in
                            VStack(alignment: .leading) {
                                Text(invite.email ?? invite.code)
                                Text(inviteStateTitle(invite.state)).font(.caption).foregroundStyle(.secondary)
                                if invite.email == nil, let url = URL(string: invite.url), url.scheme == "https" {
                                    ShareLink("Compartilhar convite existente", item: inviteMessage(url))
                                    WhatsAppShareButton(message: inviteMessage(url))
                                }
                            }
                        }
                    }
                }
                if let generated, !byEmail {
                    Section("Convite criado") {
                        Text(generated.url).textSelection(.enabled)
                        Button("Copiar link") { UIPasteboard.general.string = generated.url }
                        if let url = URL(string: generated.url), url.scheme == "https" {
                            ShareLink("Compartilhar link", item: inviteMessage(url))
                            WhatsAppShareButton(message: inviteMessage(url))
                        }
                        Button("Mostrar QR code") { showQR.toggle() }
                        if showQR, let image = inviteQR(generated.url) {
                            Image(uiImage: image)
                                .interpolation(.none)
                                .resizable().scaledToFit()
                                .frame(maxWidth: 220, maxHeight: 220)
                                .accessibilityLabel("QR code do convite")
                                .frame(maxWidth: .infinity)
                        }
                    }
                } else {
                    Button(byEmail ? "Enviar convite" : "Gerar link") { Task { await generate() } }
                        .disabled(!canSubmit || busy)
                }
                if busy { ProgressView() }
            }
            .disabled(busy)
            .navigationTitle("Convidar pessoas")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { dismiss() }.disabled(busy) } }
            .interactiveDismissDisabled(busy)
            .onChange(of: role) { _ in resetLink() }
            .onChange(of: selected) { _ in resetLink() }
            .onChange(of: byEmail) { _ in resetLink() }
        }
    }

    private var normalizedEmail: String? {
        let value = email.trimmingCharacters(in: .whitespacesAndNewlines)
        guard value.range(of: #"^[^\s@]+@[^\s@]+\.[^\s@]+$"#, options: .regularExpression) != nil else { return nil }
        return value
    }

    private var canSubmit: Bool {
        !uncertain && share.role == .owner && (share.kind != .home || !selected.isEmpty) && (!byEmail || normalizedEmail != nil)
    }

    private func generate() async {
        guard !busy, canSubmit else { return }
        busy = true
        failed = false
        defer { busy = false }
        do {
            let result = try await service.createInvite(shareId: share.id, input: .init(
                role: role,
                nodeIds: share.kind == .home ? selected.sorted() : nil,
                email: byEmail ? normalizedEmail : nil
            ))
            if byEmail { dismiss() }
            else { generated = result }
        } catch {
            uncertain = (error as? SharingLoanError) == .reconciliationRequired
            failed = !uncertain
        }
    }

    private func reconcile() async {
        guard !busy else { return }
        busy = true
        defer { busy = false }
        do {
            reviewedInvites = try await service.invites(share.id)
            failed = false
        } catch { failed = true }
    }

    private func inviteMessage(_ url: URL) -> String {
        CubbiLocalization.text("Te convidei para \(share.title) no cubbi. Entre por aqui: \(url.absoluteString)")
    }

    private func resetLink() { generated = nil; showQR = false }
    private func inviteQR(_ value: String) -> UIImage? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(value.utf8)
        filter.correctionLevel = "M"
        guard let output = filter.outputImage,
              let image = CIContext().createCGImage(output, from: output.extent) else { return nil }
        return UIImage(cgImage: image)
    }
}
