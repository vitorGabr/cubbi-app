import CubbiCore
import SwiftUI

struct NodePropertiesView: View {
    let service: InventoryExtrasService
    let nodeID: String
    let onChanged: () -> Void
    @State private var properties: [NodeProperty]
    @State private var loading = false
    @State private var errorMessage: String?
    @State private var sheet: PropertyTarget?
    @State private var requestID = UUID()
    @State private var accessDenied = false
    @State private var mutationInProgress = false

    init(service: InventoryExtrasService, nodeID: String, initial: [JSONValue] = [], onChanged: @escaping () -> Void = {}) {
        self.service = service
        self.nodeID = nodeID
        self.onChanged = onChanged
        _properties = State(initialValue: initial.compactMap { try? NodeProperty(json: $0) }.filter { $0.nodeId == nodeID })
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Detalhes").font(.title2.weight(.bold))
                Spacer()
                Button("Adicionar") { sheet = .add }
                    .disabled(accessDenied || mutationInProgress)
                    .font(.subheadline.weight(.semibold))
                    .accessibilityIdentifier("properties.add")
            }
            if properties.isEmpty && loading {
                CubbiLoadingState()
            }
            if let errorMessage {
                CubbiOfflineBanner(message: errorMessage)
            }
            if properties.isEmpty && !loading && errorMessage == nil {
                Text("Adicione quantidade, medidas, garantia e outros detalhes.")
                    .font(.subheadline)
                    .foregroundStyle(CubbiColors.secondaryForeground)
            } else {
                PropertyRows(drafts: properties.map(\.draft)) { index in
                    guard !accessDenied, !mutationInProgress, properties.indices.contains(index) else { return }
                    sheet = .edit(properties[index])
                }
            }
        }
        .task(id: nodeID) { await load() }
        .sheet(item: $sheet, onDismiss: { Task { await load() } }) { target in
            switch target {
            case .add:
                PropertyKindPickerView(existing: properties.map(\.draft), purchaseDate: purchaseDate,
                                       save: create, finish: complete)
            case .edit(let property):
                NavigationStack {
                    PropertyEditorView(initial: property.draft, typeLocked: true, purchaseDate: purchaseDate,
                                       save: { draft in try await update(property, draft: draft) },
                                       remove: { try await remove(property) }, finish: complete)
                    .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { sheet = nil } } }
                }
            }
        }
    }

    private var purchaseDate: String? {
        if let purchase = properties.first(where: { $0.kind == .purchaseDate }),
           case .date(let value) = purchase.value { return value }
        return nil
    }

    private func create(_ draft: PropertyDraft) async throws {
        try await mutate {
            let saved = try await service.createProperty(nodeID: nodeID, draft: draft)
            if !accessDenied && !properties.contains(where: { $0.id == saved.id }) { properties.append(saved) }
        }
    }

    private func update(_ property: NodeProperty, draft: PropertyDraft) async throws {
        try await mutate {
            let updated = try await service.updateProperty(nodeID: nodeID, existing: property, draft: draft)
            if !accessDenied, let index = properties.firstIndex(where: { $0.id == updated.id }) {
                properties[index] = updated
            }
        }
    }

    private func remove(_ property: NodeProperty) async throws {
        try await mutate {
            try await service.deleteProperty(nodeID: nodeID, propertyID: property.id)
            if !accessDenied { properties.removeAll { $0.id == property.id } }
        }
    }

    private func mutate(_ operation: () async throws -> Void) async throws {
        guard !accessDenied, !mutationInProgress else { throw CancellationError() }
        requestID = UUID()
        loading = false
        mutationInProgress = true
        defer { mutationInProgress = false }
        do {
            try await operation()
        } catch {
            if isDenied(error) { revoke() }
            throw error
        }
    }

    private func isDenied(_ error: Error) -> Bool {
        if let api = error as? APIError { return [401, 403, 404].contains(api.statusCode) }
        if let repository = error as? NodeRepositoryError { return [.closed, .accountChanged, .accessDenied].contains(repository) }
        return false
    }

    private func revoke() {
        let firstDenial = !accessDenied
        requestID = UUID()
        loading = false
        accessDenied = true
        properties = []
        sheet = nil
        errorMessage = CubbiLocalization.text("Este item não está mais disponível.")
        if firstDenial { onChanged() }
    }

    private func complete() {
        sheet = nil
        onChanged()
    }

    private func load() async {
        guard !mutationInProgress else { return }
        let id = UUID()
        requestID = id
        loading = true
        errorMessage = nil
        defer { if id == requestID { loading = false } }
        do {
            let fetched = try await service.properties(nodeID: nodeID)
            guard requestID == id, !Task.isCancelled else { return }
            accessDenied = false
            properties = fetched
        } catch {
            guard !Task.isCancelled else { return }
            if isDenied(error) { revoke(); return }
            guard requestID == id else { return }
            errorMessage = CubbiLocalization.text("Não foi possível atualizar os detalhes.")
        }
    }
}

struct PropertyDraftsView: View {
    @Binding var drafts: [PropertyDraft]
    @State private var target: DraftTarget?

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Detalhes").font(.headline)
                Spacer()
                Button("Adicionar") { target = .add }
            }
            PropertyRows(drafts: drafts) { index in
                if drafts.indices.contains(index) { target = .edit(index) }
            }
        }
        .sheet(item: $target) { target in
            switch target {
            case .add:
                PropertyKindPickerView(existing: drafts, purchaseDate: purchaseDate, save: { draft in
                    guard draft.kind == .custom || !drafts.contains(where: { $0.kind == draft.kind }) else {
                        throw InventoryExtraValidationError.invalidPropertyLabelOrType
                    }
                    drafts.append(draft)
                }, finish: { self.target = nil })
            case .edit(let index):
                if drafts.indices.contains(index) {
                    NavigationStack {
                        PropertyEditorView(initial: drafts[index], typeLocked: true, purchaseDate: purchaseDate,
                                           save: { draft in
                                               guard drafts.indices.contains(index) else { return }
                                               drafts[index] = draft
                                           }, remove: {
                                               if drafts.indices.contains(index) { drafts.remove(at: index) }
                                           }, finish: { self.target = nil })
                        .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar") { self.target = nil } } }
                    }
                }
            }
        }
    }

    private var purchaseDate: String? {
        if let purchase = drafts.first(where: { $0.kind == .purchaseDate }), case .date(let value) = purchase.value {
            return value
        }
        return nil
    }
}

private enum PropertyTarget: Identifiable {
    case add
    case edit(NodeProperty)
    var id: String {
        switch self {
        case .add: "add"
        case .edit(let property): "edit:" + property.id
        }
    }
}

private enum DraftTarget: Identifiable {
    case add
    case edit(Int)
    var id: String {
        switch self {
        case .add: "add"
        case .edit(let index): "edit:\(index)"
        }
    }
}

private struct PropertyRows: View {
    let drafts: [PropertyDraft]
    let select: (Int) -> Void
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        let sections = PropertyLayout.sections(kinds: drafts.map(\.kind))
        ForEach(sections.indices, id: \.self) { index in
            let section = sections[index]
            VStack(alignment: .leading, spacing: 8) {
                if section.showTitle && sections.count > 1 {
                    Text(PropertyPresentation.group(section.group))
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(CubbiColors.secondaryForeground)
                }
                LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: dynamicTypeSize.isAccessibilitySize ? 1 : section.columns)) {
                    ForEach(section.indices, id: \.self) { index in
                        Button { select(index) } label: {
                            CubbiCard { PropertyDisplayRow(draft: drafts[index]) }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }
}

private struct PropertyKindPickerView: View {
    let existing: [PropertyDraft]
    let purchaseDate: String?
    let save: (PropertyDraft) async throws -> Void
    let finish: () -> Void
    @State private var query = ""

    private var kinds: [PropertyKind] {
        PropertyDraft.availableKinds(existing: existing).filter {
            query.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
            PropertyPresentation.label($0).range(of: query, options: [.caseInsensitive, .diacriticInsensitive]) != nil
        }
    }

    var body: some View {
        NavigationStack {
            List(kinds, id: \.self) { kind in
                NavigationLink(value: kind) {
                    Label(PropertyPresentation.label(kind), systemImage: PropertyPresentation.icon(kind))
                }
            }
            .searchable(text: $query, prompt: "Buscar detalhe")
            .navigationTitle("Adicionar detalhe")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Fechar", action: finish) } }
            .navigationDestination(for: PropertyKind.self) { kind in
                PropertyEditorView(initial: .init(kind: kind, value: .empty(kind.valueType, today: InventoryCalendar.isoDate(.now))),
                                   typeLocked: false, purchaseDate: purchaseDate, save: save, finish: finish)
            }
        }
    }
}
