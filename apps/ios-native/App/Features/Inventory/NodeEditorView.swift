import CubbiCore
import SwiftUI

struct NodeEditorView: View {
    enum Kind: Equatable {
        case environment
        case item
    }

    let repository: NodeRepository
    let kind: Kind
    let existing: Node?
    @Environment(\.dismiss) private var dismiss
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
        initialTitle: String = ""
    ) {
        self.repository = repository
        self.kind = kind
        self.existing = existing
        _title = State(initialValue: existing?.title ?? initialTitle)
        _note = State(initialValue: existing?.description ?? "")
        _icon = State(initialValue: existing?.metadata["icon"]?.stringValue ?? "caixa-aberta")
        _parentID = State(initialValue: existing?.parentId ?? initialParentID)
        _parentTitle = State(initialValue: initialParentTitle)
        _savedParentID = State(initialValue: existing?.parentId)
    }

    private var isWizard: Bool { existing == nil && kind == .item }
    private var trimmedTitle: String { title.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var trimmedNote: String { note.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var titleValid: Bool { !trimmedTitle.isEmpty && trimmedTitle.count <= 200 }
    private var hasChanges: Bool {
        title != (existing?.title ?? "") || note != (existing?.description ?? "") ||
            icon != (existing?.metadata["icon"]?.stringValue ?? "caixa-aberta") || parentID != existing?.parentId
    }

    private var canSave: Bool {
        titleValid && trimmedNote.count <= 2000 && (kind == .environment || parentID != nil)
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
            .navigationTitle(navigationTitle)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    if saved == nil {
                        Button(stage > 0 && isWizard ? "Voltar" : "Fechar") {
                            if stage > 0 && isWizard { stage -= 1 } else { close() }
                        }
                        .disabled(pending)
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    if saved == nil && isWizard && stage == 3 {
                        Button("Pular") {
                            note = ""
                            Task { await submit() }
                        }
                        .disabled(pending || ambiguousCreate || !canSave)
                    } else if !isWizard {
                        Button("Salvar") { Task { await submit() } }
                            .disabled(!canSave || pending || ambiguousCreate)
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
            .confirmationDialog("Descartar alterações?", isPresented: $confirmDiscard, titleVisibility: .visible) {
                Button("Descartar", role: .destructive) { dismiss() }
                Button("Continuar editando", role: .cancel) {}
            }
            .interactiveDismissDisabled(pending || (saved == nil && hasChanges))
            .task {
                if let parentID, parentTitle == nil {
                    let local = try? await repository.localDetails(for: parentID)
                    if let local { parentTitle = local.node.title }
                    else if let remote = try? await repository.refreshDetails(for: parentID), !Task.isCancelled {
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
                    }
                    if let errorMessage { inlineError(errorMessage) }
                }
                .padding(20)
            }
            .scrollDismissesKeyboard(.interactively)
            CubbiPrimaryButton(
                title: stage == 3 ? String(localized: "Guardar item") : String(localized: "Próximo"),
                isLoading: pending
            ) {
                if stage < 3 { advance() } else { Task { await submit() } }
            }
            .disabled(!canAdvance || pending || ambiguousCreate)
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
                    locationField
                    noteField
                }
                if let errorMessage { inlineError(errorMessage) }
                CubbiPrimaryButton(title: String(localized: "Salvar"), isLoading: pending) {
                    Task { await submit() }
                }
                .disabled(!canSave || pending || ambiguousCreate)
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
                    if value.count > 200 { title = String(value.prefix(200)) }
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
                    if value.count > 2000 { note = String(value.prefix(2000)) }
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
                        Text(parentTitle ?? (parentID == nil ? String(localized: "Escolher local") : String(localized: "Local selecionado")))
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

    private func savedView(_ node: Node) -> some View {
        VStack(spacing: 20) {
            Spacer()
            Cubbi3DIcon(name: "confirmacao", size: 112)
            Text("Item guardado!").font(.largeTitle.weight(.heavy))
            Text("Agora você sabe onde encontrar.").foregroundStyle(CubbiColors.secondaryForeground)
            CubbiCard {
                HStack {
                    Cubbi3DIcon(name: icon, size: 48)
                    VStack(alignment: .leading) {
                        Text(node.title).font(.headline)
                        if let parentTitle { Text(parentTitle).font(.caption) }
                    }
                }
            }
            Spacer()
            CubbiPrimaryButton(title: String(localized: "Adicionar outro")) {
                saved = nil
                title = ""
                note = ""
                icon = "caixa-aberta"
                stage = 0
                errorMessage = nil
                ambiguousCreate = false
            }
            Button("Concluir") { dismiss() }
                .buttonStyle(.bordered)
                .frame(maxWidth: .infinity)
        }
        .multilineTextAlignment(.center)
        .padding(20)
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
            dismiss()
        }
    }

    private func submit() async {
        guard canSave && !pending && !ambiguousCreate else { return }
        pending = true
        errorMessage = nil
        defer { pending = false }
        var metadata = existing?.metadata ?? [:]
        metadata["icon"] = .string(icon)
        do {
            if let existing {
                if kind == .item && parentID != savedParentID {
                    _ = try await repository.move(id: existing.id, input: MoveNodeInput(parentId: parentID))
                    savedParentID = parentID
                }
                _ = try await repository.update(
                    id: existing.id,
                    input: UpdateNodeInput(
                        title: trimmedTitle,
                        description: kind == .item && !trimmedNote.isEmpty ? trimmedNote : nil,
                        metadata: metadata,
                        clearDescription: kind == .item && trimmedNote.isEmpty
                    )
                )
                CubbiHaptics.success()
                dismiss()
            } else {
                let created = try await repository.create(CreateNodeInput(
                    parentId: kind == .environment ? nil : parentID,
                    title: trimmedTitle,
                    description: trimmedNote.isEmpty ? nil : trimmedNote,
                    metadata: metadata
                ))
                CubbiHaptics.success()
                if isWizard { saved = created } else { dismiss() }
            }
        } catch {
            CubbiHaptics.error()
            if existing == nil {
                if let apiError = error as? APIError, (400..<500).contains(apiError.statusCode), apiError.statusCode != 408 {
                    errorMessage = String(localized: "O servidor recusou a criação. Confira os campos ou sua assinatura.")
                } else {
                    ambiguousCreate = true
                    errorMessage = String(localized: "Não foi possível confirmar se o item foi criado. Feche e confira o inventário antes de tentar novamente.")
                }
            } else {
                errorMessage = String(localized: "Não foi possível salvar todas as alterações. Confira a conexão.")
            }
        }
    }
}

enum InventoryIcons {
    static let environments = ["cama", "panela", "cabide", "chave-de-boca", "sofa", "carro", "mala-de-viagem", "caixa-de-ferramentas", "banheiro", "livro", "caixa-aberta"]
    static let items = ["chave", "fone-de-ouvido", "livro", "caixa-de-ferramentas", "mochila", "mala-de-viagem", "caixa-aberta", "pilhas", "controle-remoto", "carregador", "camera", "lanterna", "chave-de-boca", "tesoura", "kit-de-costura", "guarda-chuva", "carro", "tenis", "oculos", "documentos", "remedios", "panela", "cabide", "bloco-de-notas", "lapis", "cama", "sofa"]

    static func label(_ icon: String) -> String {
        switch icon {
        case "cama": return String(localized: "Cama")
        case "panela": return String(localized: "Panela")
        case "cabide": return String(localized: "Cabide")
        case "chave-de-boca": return String(localized: "Ferramenta")
        case "sofa": return String(localized: "Sofá")
        case "carro": return String(localized: "Carro")
        case "mala-de-viagem": return String(localized: "Mala")
        case "caixa-de-ferramentas": return String(localized: "Ferramentas")
        case "banheiro": return String(localized: "Banheiro")
        case "livro": return String(localized: "Livro")
        case "caixa-aberta": return String(localized: "Caixa")
        case "chave": return String(localized: "Chave")
        case "fone-de-ouvido": return String(localized: "Fone")
        case "mochila": return String(localized: "Mochila")
        case "pilhas": return String(localized: "Pilhas")
        case "controle-remoto": return String(localized: "Controle")
        case "carregador": return String(localized: "Carregador")
        case "camera": return String(localized: "Câmera")
        case "lanterna": return String(localized: "Lanterna")
        case "tesoura": return String(localized: "Tesoura")
        case "kit-de-costura": return String(localized: "Costura")
        case "guarda-chuva": return String(localized: "Guarda-chuva")
        case "tenis": return String(localized: "Tênis")
        case "oculos": return String(localized: "Óculos")
        case "documentos": return String(localized: "Documentos")
        case "remedios": return String(localized: "Remédios")
        case "bloco-de-notas": return String(localized: "Notas")
        case "lapis": return String(localized: "Lápis")
        default: return icon
        }
    }
}
