import CubbiCore
import PhotosUI
import SwiftUI
import UIKit

struct NodeEditorView: View {
    enum Kind: Equatable {
        case environment
        case item
    }

    let repository: NodeRepository
    let kind: Kind
    let existing: Node?
    let onEnvironmentCreated: (Node) -> Void
    private let originalTitle: String
    private let originalParentID: String?
    private let originalIcon: String
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var session: NativeSessionFeatures
    @StateObject private var draftPhotos = InventoryDraftPhotos()
    @StateObject private var work = MediaScreenWork()
    @State private var active = true
    @State private var presentationEpoch: UInt64?
    @State private var propertyDrafts: [PropertyDraft] = []
    @State private var unconfirmedProperties: [PropertyDraft] = []
    @State private var pickedPhotos: [PhotosPickerItem] = []
    @State private var showCamera = false
    @State private var showExistingPhotos = false
    @State private var paywallReason: SubscriptionView.Reason = .items
    @State private var showPaywall = false
    @State private var title: String
    @State private var note: String
    @State private var icon: String
    @State private var parentID: String?
    @State private var parentTitle: String?
    @State private var savedParentID: String?
    @State private var stage = 0
    @State private var saved: Node?
    @State private var pending = false
    @State private var errorMessage: String?
    @State private var showLocation = false
    @State private var confirmDiscard = false
    @State private var ambiguousCreate = false

    init(
        repository: NodeRepository,
        kind: Kind,
        existing: Node? = nil,
        initialParentID: String? = nil,
        initialParentTitle: String? = nil,
        initialTitle: String = "",
        onEnvironmentCreated: @escaping (Node) -> Void = { _ in }
    ) {
        self.repository = repository
        self.kind = kind
        self.existing = existing
        self.onEnvironmentCreated = onEnvironmentCreated
        let initialIcon = existing?.metadata["icon"]?.stringValue ?? "caixa-aberta"
        let safeIcon = kind == .environment && !InventoryIcons.environments.contains(initialIcon) ? "caixa-aberta" : initialIcon
        self.originalTitle = existing?.title ?? initialTitle
        self.originalParentID = existing?.parentId ?? initialParentID
        self.originalIcon = safeIcon
        _title = State(initialValue: existing?.title ?? initialTitle)
        _note = State(initialValue: existing?.description ?? "")
        _icon = State(initialValue: safeIcon)
        _parentID = State(initialValue: existing?.parentId ?? initialParentID)
        _parentTitle = State(initialValue: initialParentTitle)
        _savedParentID = State(initialValue: existing?.parentId)
    }

    private var isWizard: Bool { existing == nil && kind == .item }
    private var trimmedTitle: String { title.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var trimmedNote: String { note.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var titleValid: Bool { !trimmedTitle.isEmpty && trimmedTitle.utf16.count <= 200 }
    private var hasChanges: Bool {
        title != originalTitle || note != (existing?.description ?? "") ||
            icon != originalIcon || parentID != originalParentID ||
            !propertyDrafts.isEmpty || draftPhotos.hasPhotos
    }

    private var canSave: Bool {
        titleValid && trimmedNote.utf16.count <= 2000 &&
            (kind == .environment ? InventoryIcons.environments.contains(icon) : parentID != nil) &&
            (existing == nil || hasChanges)
    }

    var body: some View {
        NavigationStack {
            Group {
                if let saved, isWizard {
                    savedView(saved)
                } else if isWizard {
                    wizard
                } else {
                    editForm
                }
            }
            .background(CubbiColors.background)
            .background(InventoryEditorLifetime { cancelAndClear() })
            .opacity(active && presentationEpoch == session.revocationEpoch && !session.revocationInProgress ? 1 : 0)
            .allowsHitTesting(active && presentationEpoch == session.revocationEpoch && !session.revocationInProgress)
            .accessibilityHidden(!active || presentationEpoch != session.revocationEpoch || session.revocationInProgress)
            .navigationTitle(navigationTitle)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    if saved == nil {
                        Button(stage > 0 && isWizard ? "Voltar" : "Fechar") {
                            if stage > 0 && isWizard { stage -= 1 } else { close() }
                        }
                        .disabled(pending || draftPhotos.preparing || work.running)
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    if saved == nil && isWizard && stage == 3 {
                        Button("Pular") {
                            note = ""
                            work.start { await submit() }
                        }
                        .disabled(pending || ambiguousCreate || !canSave || draftPhotos.preparing || work.running)
                    } else if !isWizard {
                        Button("Salvar") { work.start { await submit() } }
                            .disabled(!canSave || pending || ambiguousCreate || work.running)
                    }
                }
            }
            .sheet(isPresented: $showLocation) {
                NodeLocationPickerView(repository: repository, excludedID: existing?.id, currentID: parentID, allowingCurrent: true) { place in
                    parentID = place.id
                    parentTitle = place.title
                    showLocation = false
                    CubbiHaptics.selection()
                }
            }
            .fullScreenCover(isPresented: $showCamera) {
                CubbiCameraCaptureView(maxCount: draftPhotos.remaining(limit: session.planAccess.imagesPerNode),
                                       hint: CubbiLocalization.text("Fotografe o que você guardou.")) { urls in
                    let epoch = session.revocationEpoch
                    if !active || session.revocationInProgress || !work.start({
                        await draftPhotos.add(urls, limit: session.planAccess.imagesPerNode,
                                              validate: { try await validateOperation(epoch: epoch) })
                    }) {
                        for url in urls { CubbiMediaFiles.remove(url) }
                    }
                }
            }
            .fullScreenCover(isPresented: $showExistingPhotos) {
                if let existing {
                    InventoryMediaPaywallHost(reason: .photos) { paywall in
                        NodePhotoManagerView(nodeID: existing.id, title: existing.title, media: session.media,
                                             imagesPerNode: session.planAccess.imagesPerNode,
                                             isPremium: session.planAccess.isPremium,
                                             onChanged: {
                                                 let epoch = session.revocationEpoch
                                                 Task {
                                                     guard (try? await validateOperation(epoch: epoch)) != nil else { return }
                                                     try? await repository.invalidateInventoryExtras(nodeID: existing.id)
                                                     guard (try? await validateOperation(epoch: epoch)) != nil else { return }
                                                     await session.refreshPlan()
                                                 }
                                             },
                                             onPaywall: { paywall.wrappedValue = true })
                    }
                }
            }
            .sheet(isPresented: $showPaywall, onDismiss: {
                let epoch = session.revocationEpoch
                Task {
                    guard (try? await validateOperation(epoch: epoch)) != nil else { return }
                    await session.refreshPlan()
                }
            }) {
                InventoryPaywallSheet(reason: paywallReason)
            }
            .onChange(of: pickedPhotos) { items in
                guard !items.isEmpty else { return }
                let limit = session.planAccess.imagesPerNode
                pickedPhotos = []
                let epoch = session.revocationEpoch
                guard active, !session.revocationInProgress else { return }
                work.start {
                    await draftPhotos.importPicked(items, limit: limit,
                                                   validate: { try await validateOperation(epoch: epoch) })
                }
            }
            .confirmationDialog("Descartar alterações?", isPresented: $confirmDiscard, titleVisibility: .visible) {
                Button("Descartar", role: .destructive) { cancelAndClear(); dismiss() }
                Button("Continuar editando", role: .cancel) {}
            }
            .interactiveDismissDisabled(work.running || pending || draftPhotos.preparing || (saved == nil && hasChanges))
            .onAppear {
                if presentationEpoch == nil { presentationEpoch = session.revocationEpoch }
            }
            .onChange(of: session.revocationEpoch) { _ in
                cancelAndClear()
                showLocation = false
                showCamera = false
                showExistingPhotos = false
                showPaywall = false
                dismiss()
            }
            .onDisappear {
                if !showCamera && !showExistingPhotos && !showPaywall && !showLocation {
                    cancelAndClear()
                }
            }
            .task { if active && !session.revocationInProgress { await session.refreshPlan() } }
            .task {
                let epoch = session.revocationEpoch
                if let parentID, parentTitle == nil {
                    let local = try? await repository.localDetails(for: parentID)
                    guard (try? await validateOperation(epoch: epoch)) != nil, self.parentID == parentID else { return }
                    if let local { parentTitle = local.node.title }
                    else if let remote = try? await repository.refreshDetails(for: parentID),
                            (try? await validateOperation(epoch: epoch)) != nil,
                            self.parentID == parentID {
                        parentTitle = remote.node.title
                    }
                }
            }
        }
    }

    private var navigationTitle: Text {
        if saved != nil { return Text("Item guardado") }
        if isWizard { return Text("Etapa \(stage + 1) de 4") }
        if kind == .environment { return existing == nil ? Text("Novo ambiente") : Text("Editar ambiente") }
        return Text("Editar item")
    }

    private var wizard: some View {
        VStack(spacing: 12) {
            ProgressView(value: Double(stage + 1), total: 4)
                .tint(CubbiColors.primary)
                .padding(.horizontal, 20)
                .accessibilityLabel("Etapa \(stage + 1) de 4")
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    switch stage {
                    case 0:
                        Text("Escolha um ícone").font(.largeTitle.weight(.heavy))
                        Text("Como seu item vai aparecer?").foregroundStyle(CubbiColors.secondaryForeground)
                        draftPhotoPicker
                        iconPicker
                    case 1:
                        Cubbi3DIcon(name: icon, size: 90).frame(maxWidth: .infinity)
                        Text("O que você guardou?").font(.largeTitle.weight(.heavy))
                        titleField
                    case 2:
                        Text("Onde você guardou?").font(.largeTitle.weight(.heavy))
                        locationField
                    default:
                        Text("Algum detalhe?").font(.largeTitle.weight(.heavy))
                        noteField
                        PropertyDraftsView(drafts: $propertyDrafts)
                    }
                    if let errorMessage { inlineError(errorMessage) }
                }
                .padding(20)
            }
            .scrollDismissesKeyboard(.interactively)
            CubbiPrimaryButton(
                title: stage == 3 ? CubbiLocalization.text("Guardar item") : CubbiLocalization.text("Próximo"),
                isLoading: pending
            ) {
                if stage < 3 { advance() } else { work.start { await submit() } }
            }
            .disabled(!canAdvance || pending || ambiguousCreate || draftPhotos.preparing || work.running)
            .padding(20)
        }
    }

    private var editForm: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                titleField
                Text("Escolha um ícone").font(.headline)
                iconPicker
                if kind == .item {
                    if existing != nil {
                        Button { showExistingPhotos = true } label: {
                            Label("Gerenciar fotos", systemImage: "photo.on.rectangle")
                        }.buttonStyle(.bordered)
                    }
                    locationField
                    noteField
                }
                if let errorMessage { inlineError(errorMessage) }
                CubbiPrimaryButton(title: CubbiLocalization.text("Salvar"), isLoading: pending) {
                    work.start { await submit() }
                }
                .disabled(!canSave || pending || ambiguousCreate || work.running)
            }
            .padding(20)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private var titleField: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(kind == .environment ? "Nome do ambiente" : "Nome do item")
                .font(.headline)
            TextField(kind == .environment ? "Ex.: Quarto" : "Ex.: Controle remoto", text: $title)
                .textInputAutocapitalization(.sentences)
                .submitLabel(.next)
                .padding(14)
                .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
                .accessibilityIdentifier("inventory.editor.title")
                .onChange(of: title) { value in
                    if value.utf16.count > 200 { title = Self.limitUTF16(value, to: 200) }
                }
        }
    }

    private var noteField: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Observação").font(.headline)
            TextField("Ex.: dentro da caixa azul", text: $note, axis: .vertical)
                .lineLimit(3...8)
                .padding(14)
                .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 14))
                .accessibilityIdentifier("inventory.editor.note")
                .onChange(of: note) { value in
                    if value.utf16.count > 2000 { note = Self.limitUTF16(value, to: 2000) }
                }
        }
    }

    private var locationField: some View {
        Button {
            showLocation = true
        } label: {
            CubbiCard {
                HStack {
                    Cubbi3DIcon(name: "localizacao", size: 44)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Local").font(.caption).foregroundStyle(CubbiColors.secondaryForeground)
                        Text(parentTitle ?? (parentID == nil ? CubbiLocalization.text("Escolher local") : CubbiLocalization.text("Local selecionado")))
                            .font(.headline)
                            .foregroundStyle(CubbiColors.foreground)
                    }
                    Spacer()
                    Image(systemName: "chevron.right").font(.caption)
                }
            }
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("inventory.editor.location")
    }

    private var iconPicker: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 68), spacing: 12)], spacing: 12) {
            ForEach(kind == .environment ? InventoryIcons.environments : InventoryIcons.items, id: \.self) { candidate in
                Button {
                    icon = candidate
                    CubbiHaptics.selection()
                } label: {
                    VStack(spacing: 4) {
                        Cubbi3DIcon(name: candidate, size: 44)
                        Text(InventoryIcons.label(candidate))
                            .font(.caption2)
                            .multilineTextAlignment(.center)
                            .lineLimit(2)
                    }
                    .frame(maxWidth: .infinity, minHeight: 78)
                    .background(icon == candidate ? CubbiColors.accent : CubbiColors.inset, in: RoundedRectangle(cornerRadius: 12))
                    .overlay {
                        if icon == candidate {
                            RoundedRectangle(cornerRadius: 12).strokeBorder(CubbiColors.primary, lineWidth: 2)
                        }
                    }
                    .foregroundStyle(CubbiColors.foreground)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(icon == candidate ? .isSelected : [])
            }
        }
    }

    private var draftPhotoPicker: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Fotos").font(.headline)
            let remaining = draftPhotos.remaining(limit: session.planAccess.imagesPerNode)
            if !draftPhotos.batch.drafts.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(alignment: .top, spacing: 12) {
                        ForEach(draftPhotos.batch.drafts, id: \.id) { draft in
                            if case .local(let file, _) = draft.source {
                                VStack(spacing: 4) {
                                    InventoryDraftThumbnail(url: file.url)
                                        .contextMenu {
                                            Button("Mover foto para a esquerda") { draftPhotos.move(draft, offset: -1) }
                                                .disabled(!draftPhotos.canMove(draft, offset: -1))
                                            Button("Mover foto para a direita") { draftPhotos.move(draft, offset: 1) }
                                                .disabled(!draftPhotos.canMove(draft, offset: 1))
                                        }
                                        .accessibilityAction(named: Text("Mover foto para a esquerda")) { draftPhotos.move(draft, offset: -1) }
                                        .accessibilityAction(named: Text("Mover foto para a direita")) { draftPhotos.move(draft, offset: 1) }
                                    if draft.id == draftPhotos.batch.drafts.first?.id {
                                        Text("Capa").font(.caption)
                                    }
                                    HStack {
                                        Button {
                                            draftPhotos.makeCover(draft)
                                        } label: {
                                            Image(systemName: "star")
                                                .frame(width: 34, height: 44)
                                        }.accessibilityLabel("Definir capa")
                                        Button(role: .destructive) {
                                            draftPhotos.remove(draft)
                                        } label: {
                                            Image(systemName: "xmark")
                                                .frame(width: 34, height: 44)
                                        }.accessibilityLabel("Remover foto")
                                    }
                                    .buttonStyle(.plain)
                                }
                            }
                        }
                    }
                }
            }
            if remaining > 0 {
                HStack {
                    Button { showCamera = true } label: { Label("Câmera", systemImage: "camera") }
                        .buttonStyle(.bordered)
                    PhotosPicker(selection: $pickedPhotos, maxSelectionCount: max(1, remaining), matching: .images) {
                        Label("Galeria", systemImage: "photo.on.rectangle")
                    }
                    .buttonStyle(.bordered)
                }
                .disabled(draftPhotos.preparing || work.running)
            } else if !session.planAccess.isPremium {
                Button {
                    paywallReason = .photos
                    showPaywall = true
                } label: { Label("Adicionar mais fotos", systemImage: "plus.circle") }
                    .buttonStyle(.bordered)
            } else {
                Text("Limite de fotos atingido.").font(.footnote)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            }
            if draftPhotos.preparing { ProgressView("Preparando fotos…") }
            if let error = draftPhotos.error { inlineError(error) }
        }
    }

    private func savedView(_ node: Node) -> some View {
        ScrollView {
            VStack(spacing: 20) {
                Cubbi3DIcon(name: "confirmacao", size: 112)
                Text("Item guardado!").font(.largeTitle.weight(.heavy))
                Text(pending ? "Concluindo detalhes e fotos…" : "Agora você sabe onde encontrar.")
                    .foregroundStyle(CubbiColors.secondaryForeground)
                CubbiCard {
                    HStack {
                        if let photo = draftPhotos.batch.acknowledgedImages.first,
                           let expires = InventoryCalendar.instant(photo.urlExpiresAt), expires > .now,
                           let url = URL(string: photo.url) {
                            CubbiRemoteImage(url: url, maxPixelSize: 160, expiresAt: photo.urlExpiresAt)
                                .frame(width: 52, height: 52)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                        } else {
                            Cubbi3DIcon(name: icon, size: 48)
                        }
                        VStack(alignment: .leading) {
                            Text(node.title).font(.headline)
                            if let parentTitle { Text(parentTitle).font(.caption) }
                        }
                    }
                }
                if pending {
                    ProgressView("Salvando…")
                } else {
                    if !unconfirmedProperties.isEmpty {
                        CubbiOfflineBanner(message: CubbiLocalization.text("O item foi guardado, mas alguns detalhes não foram confirmados. Confira no inventário antes de adicioná-los novamente: ") +
                            unconfirmedProperties.map { PropertyPresentation.label($0) }.joined(separator: ", "))
                    }
                    if !draftPhotos.failures.isEmpty {
                        CubbiOfflineBanner(message: CubbiLocalization.text("O item foi guardado, mas nem todas as fotos ou sua ordem foram confirmadas."))
                        Button("Tentar concluir fotos") {
                            work.start { await completePhotos(nodeID: node.id) }
                        }.buttonStyle(.bordered)
                    }
                    CubbiPrimaryButton(title: CubbiLocalization.text("Adicionar outro")) {
                        draftPhotos.reset()
                        propertyDrafts = []
                        unconfirmedProperties = []
                        saved = nil
                        title = ""
                        note = ""
                        icon = "caixa-aberta"
                        stage = 0
                        errorMessage = nil
                        ambiguousCreate = false
                    }
                    Button("Concluir") { cancelAndClear(); dismiss() }
                        .buttonStyle(.bordered)
                        .frame(maxWidth: .infinity)
                }
            }
            .multilineTextAlignment(.center)
            .padding(20)
        }
    }

    private func inlineError(_ message: String) -> some View {
        Text(message)
            .font(.footnote)
            .foregroundStyle(CubbiColors.destructive)
    }

    private var canAdvance: Bool {
        switch stage {
        case 1: return titleValid
        case 2: return parentID != nil
        case 3: return canSave
        default: return true
        }
    }

    private func advance() {
        guard canAdvance else { return }
        stage += 1
        errorMessage = nil
        CubbiHaptics.selection()
    }

    private func close() {
        if hasChanges {
            confirmDiscard = true
        } else {
            cancelAndClear()
            dismiss()
        }
    }

    private static func limitUTF16(_ text: String, to maxLength: Int) -> String {
        var count = 0
        return String(text.prefix(while: { character in
            count += String(character).utf16.count
            return count <= maxLength
        }))
    }

    private func validateOperation(epoch: UInt64) async throws {
        try Task.checkCancellation()
        guard active, !session.revocationInProgress, session.revocationEpoch == epoch,
              presentationEpoch == nil || presentationEpoch == epoch else { throw CancellationError() }
        try await session.api.validateSession(accountID: session.accountID, generation: session.generation)
        try Task.checkCancellation()
        guard active, !session.revocationInProgress, session.revocationEpoch == epoch,
              presentationEpoch == nil || presentationEpoch == epoch else { throw CancellationError() }
    }

    private func cancelAndClear() {
        guard active else { return }
        active = false
        work.cancel()
        pickedPhotos = []
        draftPhotos.reset()
        propertyDrafts = []
        unconfirmedProperties = []
        title = ""
        note = ""
        parentTitle = nil
        saved = nil
        errorMessage = nil
    }

    private func submit() async {
        guard active && !session.revocationInProgress && canSave && !pending && !ambiguousCreate && !draftPhotos.preparing && saved == nil else { return }
        let epoch = session.revocationEpoch
        pending = true
        errorMessage = nil
        defer { pending = false }
        var metadata = existing?.metadata ?? [:]
        metadata["icon"] = .string(icon)
        var moved = false
        do {
            try await validateOperation(epoch: epoch)
            if let existing {
                if kind == .item && parentID != savedParentID {
                    _ = try await repository.move(id: existing.id, input: MoveNodeInput(parentId: parentID))
                    try await validateOperation(epoch: epoch)
                    savedParentID = parentID
                    moved = true
                }
                try await validateOperation(epoch: epoch)
                _ = try await repository.update(
                    id: existing.id,
                    input: UpdateNodeInput(
                        title: trimmedTitle,
                        description: kind == .item && !trimmedNote.isEmpty ? trimmedNote : nil,
                        metadata: metadata,
                        clearDescription: kind == .item && trimmedNote.isEmpty
                    )
                )
                try await validateOperation(epoch: epoch)
                CubbiHaptics.success()
                dismiss()
            } else {
                let created = try await repository.create(CreateNodeInput(
                    parentId: kind == .environment ? nil : parentID,
                    title: trimmedTitle,
                    description: trimmedNote.isEmpty ? nil : trimmedNote,
                    metadata: metadata
                ))
                try await validateOperation(epoch: epoch)
                CubbiHaptics.success()
                if isWizard {
                    saved = created
                    await commitDraftProperties(nodeID: created.id, epoch: epoch)
                    try await validateOperation(epoch: epoch)
                    await draftPhotos.commit(nodeID: created.id, media: session.media,
                                            validate: { try await validateOperation(epoch: epoch) })
                    try await validateOperation(epoch: epoch)
                    try? await repository.invalidateInventoryExtras(nodeID: created.id)
                    if draftPhotos.failures.contains(where: { $0.failure.planLimitReached }) {
                        paywallReason = .photos
                        showPaywall = true
                    }
                    _ = try? await repository.refreshDetails(for: created.id)
                } else {
                    onEnvironmentCreated(created)
                    dismiss()
                }
                if (try? await validateOperation(epoch: epoch)) != nil { await session.refreshSummary() }
            }
        } catch {
            guard active, !Task.isCancelled, session.revocationEpoch == epoch, !session.revocationInProgress else { return }
            if ExtrasAccessFailure.isDenied(error) {
                cancelAndClear()
                dismiss()
                return
            }
            CubbiHaptics.error()
            if existing == nil {
                if let apiError = error as? APIError, apiError.code == "plan-limit-exceeded" {
                    paywallReason = .items
                    showPaywall = true
                    errorMessage = CubbiLocalization.text("Você atingiu o limite de itens do seu plano.")
                } else if let apiError = error as? APIError, (400..<500).contains(apiError.statusCode), apiError.statusCode != 408 {
                    errorMessage = CubbiLocalization.text("O servidor recusou a criação. Confira os campos ou sua assinatura.")
                } else {
                    ambiguousCreate = true
                    errorMessage = CubbiLocalization.text("Não foi possível confirmar se o item foi criado. Feche e confira o inventário antes de tentar novamente.")
                }
            } else {
                errorMessage = moved
                    ? CubbiLocalization.text("O item foi movido, mas não foi possível confirmar as outras alterações. Confira o item antes de continuar.")
                    : CubbiLocalization.text("Não foi possível salvar todas as alterações. Confira a conexão.")
            }
        }
    }
    private func commitDraftProperties(nodeID: String, epoch: UInt64) async {
        let queued = propertyDrafts
        propertyDrafts = []
        unconfirmedProperties = []
        for draft in queued {
            do {
                try await validateOperation(epoch: epoch)
                _ = try await session.extras.createProperty(nodeID: nodeID, draft: draft)
                try await validateOperation(epoch: epoch)
            } catch {
                guard active, !Task.isCancelled, session.revocationEpoch == epoch, !session.revocationInProgress else { return }
                unconfirmedProperties.append(draft)
            }
        }
    }

    private func completePhotos(nodeID: String) async {
        guard active, !session.revocationInProgress, !pending, saved?.id == nodeID else { return }
        let epoch = session.revocationEpoch
        pending = true
        defer { pending = false }
        await draftPhotos.commit(nodeID: nodeID, media: session.media,
                                validate: { try await validateOperation(epoch: epoch) })
        guard (try? await validateOperation(epoch: epoch)) != nil else { return }
        try? await repository.invalidateInventoryExtras(nodeID: nodeID)
        if draftPhotos.failures.contains(where: { $0.failure.planLimitReached }) {
            paywallReason = .photos
            showPaywall = true
        }
        _ = try? await repository.refreshDetails(for: nodeID)
        guard (try? await validateOperation(epoch: epoch)) != nil else { return }
        await session.refreshPlan()
    }
}

@MainActor
private struct InventoryEditorLifetime: UIViewRepresentable {
    let onUnmount: @MainActor () -> Void

    @MainActor final class Coordinator {
        var onUnmount: @MainActor () -> Void
        init(_ onUnmount: @escaping @MainActor () -> Void) { self.onUnmount = onUnmount }
    }

    func makeCoordinator() -> Coordinator { Coordinator(onUnmount) }
    func makeUIView(context: Context) -> UIView {
        let view = UIView(frame: .zero)
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        return view
    }
    func updateUIView(_ uiView: UIView, context: Context) {
        context.coordinator.onUnmount = onUnmount
    }
    static func dismantleUIView(_ uiView: UIView, coordinator: Coordinator) {
        let cleanup = coordinator.onUnmount
        Task { @MainActor in cleanup() }
    }
}

enum InventoryIcons {
    static let environments = ["cama", "panela", "cabide", "chave-de-boca", "sofa", "carro", "mala-de-viagem", "caixa-de-ferramentas", "banheiro", "livro", "caixa-aberta"]
    static let items = ["chave", "fone-de-ouvido", "livro", "caixa-de-ferramentas", "mochila", "mala-de-viagem", "caixa-aberta", "pilhas", "controle-remoto", "carregador", "camera", "lanterna", "chave-de-boca", "tesoura", "kit-de-costura", "guarda-chuva", "carro", "tenis", "oculos", "documentos", "remedios", "panela", "cabide", "bloco-de-notas", "lapis", "cama", "sofa"]

    static func label(_ icon: String) -> String {
        switch icon {
        case "cama": return CubbiLocalization.text("Cama")
        case "panela": return CubbiLocalization.text("Panela")
        case "cabide": return CubbiLocalization.text("Cabide")
        case "chave-de-boca": return CubbiLocalization.text("Ferramenta")
        case "sofa": return CubbiLocalization.text("Sofá")
        case "carro": return CubbiLocalization.text("Carro")
        case "mala-de-viagem": return CubbiLocalization.text("Mala")
        case "caixa-de-ferramentas": return CubbiLocalization.text("Ferramentas")
        case "banheiro": return CubbiLocalization.text("Banheiro")
        case "livro": return CubbiLocalization.text("Livro")
        case "caixa-aberta": return CubbiLocalization.text("Caixa")
        case "chave": return CubbiLocalization.text("Chave")
        case "fone-de-ouvido": return CubbiLocalization.text("Fone")
        case "mochila": return CubbiLocalization.text("Mochila")
        case "pilhas": return CubbiLocalization.text("Pilhas")
        case "controle-remoto": return CubbiLocalization.text("Controle")
        case "carregador": return CubbiLocalization.text("Carregador")
        case "camera": return CubbiLocalization.text("Câmera")
        case "lanterna": return CubbiLocalization.text("Lanterna")
        case "tesoura": return CubbiLocalization.text("Tesoura")
        case "kit-de-costura": return CubbiLocalization.text("Costura")
        case "guarda-chuva": return CubbiLocalization.text("Guarda-chuva")
        case "tenis": return CubbiLocalization.text("Tênis")
        case "oculos": return CubbiLocalization.text("Óculos")
        case "documentos": return CubbiLocalization.text("Documentos")
        case "remedios": return CubbiLocalization.text("Remédios")
        case "bloco-de-notas": return CubbiLocalization.text("Notas")
        case "lapis": return CubbiLocalization.text("Lápis")
        default: return icon
        }
    }
}
