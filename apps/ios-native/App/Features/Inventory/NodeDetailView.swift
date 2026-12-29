import CubbiCore
import SwiftUI

struct NodeDetailView: View {
    let id: String
    let repository: NodeRepository
    @Environment(\.dismiss) private var dismiss
    @StateObject private var model: NodeDetailModel
    @State private var showEdit = false
    @State private var showMove = false
    @State private var showCreate = false
    @State private var confirmDelete = false
    @State private var pending = false
    @State private var mutationError: String?
    @State private var selection = 0

    init(id: String, repository: NodeRepository) {
        self.id = id
        self.repository = repository
        _model = StateObject(wrappedValue: NodeDetailModel(id: id, repository: repository))
    }

    var body: some View {
        Group {
            if let details = model.details {
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        if let error = model.detailsError {
                            CubbiOfflineBanner(message: error)
                        }
                        if details.node.parentId != nil {
                            photoHero(details)
                        }
                        header(details)
                        childrenSection
                        propertiesSection(details)
                        remindersSection(details)
                        historySection(details)
                    }
                    .padding(20)
                }
                .refreshable { await model.load() }
                .safeAreaInset(edge: .bottom) {
                    if details.node.parentId != nil {
                        HStack {
                            CubbiPrimaryButton(title: String(localized: "Mover"), systemImage: "mappin.and.ellipse", isLoading: pending) {
                                showMove = true
                            }
                            Button { showEdit = true } label: {
                                Image(systemName: "pencil").font(.headline)
                                    .frame(width: 56, height: 56)
                            }
                            .buttonStyle(.bordered)
                            .accessibilityLabel("Editar")
                            .disabled(pending)
                        }
                        .padding(.horizontal, 20)
                        .padding(.vertical, 8)
                        .background(.regularMaterial)
                    }
                }
            } else if let error = model.detailsError {
                CubbiErrorState(message: error, retry: { Task { await model.load() } })
            } else {
                CubbiLoadingState(title: String(localized: "Abrindo…"))
            }
        }
        .background(CubbiColors.background)
        .navigationTitle(model.details?.node.title ?? "")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                if model.details != nil {
                    Menu {
                        Button { showEdit = true } label: { Label("Editar", systemImage: "pencil") }
                        Button { showCreate = true } label: { Label("Adicionar item", systemImage: "plus") }
                        if model.details?.node.parentId != nil {
                            Button { showMove = true } label: { Label("Mover", systemImage: "mappin") }
                        }
                        Button(role: .destructive) { confirmDelete = true } label: { Label("Excluir", systemImage: "trash") }
                    } label: {
                        Image(systemName: "ellipsis.circle")
                    }
                    .disabled(pending)
                    .accessibilityLabel("Ações")
                }
            }
        }
        .task { await model.load() }
        .sheet(isPresented: $showEdit, onDismiss: refresh) {
            if let node = model.details?.node {
                NodeEditorView(repository: repository, kind: node.parentId == nil ? .environment : .item, existing: node)
            }
        }
        .fullScreenCover(isPresented: $showCreate, onDismiss: refresh) {
            NodeEditorView(repository: repository, kind: .item, initialParentID: id, initialParentTitle: model.details?.node.title)
        }
        .sheet(isPresented: $showMove) {
            NodeLocationPickerView(
                repository: repository,
                excludedID: id,
                currentID: model.details?.node.parentId
            ) { parent in
                showMove = false
                Task { await move(to: parent.id) }
            }
        }
        .confirmationDialog("Excluir?", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("Excluir", role: .destructive) { Task { await delete() } }
            Button("Cancelar", role: .cancel) {}
        } message: {
            Text("Esta ação exclui o item ou ambiente. Os objetos guardados nele também podem ser afetados.")
        }
        .alert("Não foi possível concluir", isPresented: Binding(
            get: { mutationError != nil }, set: { if !$0 { mutationError = nil } }
        )) {
            Button("OK", role: .cancel) {}
        } message: { Text(mutationError ?? "") }
    }

    private func photoHero(_ details: NodeDetails) -> some View {
        Group {
            if details.images.isEmpty {
                Cubbi3DIcon(name: details.node.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 112)
                    .frame(maxWidth: .infinity)
                    .frame(height: 170)
            } else {
                TabView(selection: $selection) {
                    ForEach(Array(details.images.sorted(by: { $0.position < $1.position }).enumerated()), id: \.element.id) { index, image in
                        CubbiRemoteImage(url: validImageURL(image), contentMode: .fit, maxPixelSize: 1000)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .tag(index)
                    }
                }
                .tabViewStyle(.page(indexDisplayMode: details.images.count > 1 ? .automatic : .never))
                .frame(height: 260)
                .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 16))
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .accessibilityLabel("Fotos do item")
            }
        }
    }

    private func validImageURL(_ image: NodeImage) -> URL? {
        guard let expires = InventoryDates.parse(image.urlExpiresAt), expires > .now else { return nil }
        return URL(string: image.url)
    }

    private func header(_ details: NodeDetails) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            if details.node.parentId == nil {
                Cubbi3DIcon(name: details.node.metadata["icon"]?.stringValue ?? "caixa-aberta", size: 64)
            }
            Text(details.node.title)
                .font(.largeTitle.weight(.heavy))
                .foregroundStyle(CubbiColors.foreground)
                .accessibilityAddTraits(.isHeader)
            if let parent = details.path.last(where: { $0.id == details.node.parentId }) {
                NavigationLink(value: InventoryRoute.node(parent.id)) {
                    CubbiCard {
                        HStack {
                            Cubbi3DIcon(name: "localizacao", size: 42)
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Guardado em").font(.caption)
                                Text(details.path.filter { $0.id != details.node.id }.map(\.title).joined(separator: " · "))
                                    .font(.headline)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.caption)
                        }
                        .foregroundStyle(CubbiColors.primary)
                    }
                }
                .buttonStyle(.plain)
            }
            if let note = details.node.description, !note.isEmpty {
                CubbiCard {
                    HStack(alignment: .top) {
                        Cubbi3DIcon(name: "bloco-de-notas", size: 28)
                        Text(note).font(.body)
                    }
                }
            }
        }
    }

    private var childrenSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Itens guardados").font(.title2.weight(.bold))
                Spacer()
                Button("Adicionar") { showCreate = true }
                    .font(.subheadline.weight(.semibold))
            }
            if let children = model.children {
                if children.isEmpty {
                    Text("Nenhum item guardado aqui.")
                        .font(.subheadline)
                        .foregroundStyle(CubbiColors.secondaryForeground)
                } else {
                    LazyVStack(spacing: 8) {
                        ForEach(children, id: \.id) { child in
                            NavigationLink(value: InventoryRoute.node(child.id)) {
                                InventoryNodeRow(item: child)
                            }
                            .buttonStyle(.plain)
                            Divider()
                        }
                    }
                }
            } else if let error = model.childrenError {
                CubbiErrorState(message: error, retry: { Task { await model.loadChildren() } })
            } else {
                CubbiLoadingState(title: String(localized: "Carregando itens…"))
            }
            if model.children != nil, let error = model.childrenError {
                CubbiOfflineBanner(message: error)
            }
        }
    }

    @ViewBuilder private func propertiesSection(_ details: NodeDetails) -> some View {
        let properties = details.properties.compactMap(DisplayedProperty.init)
        if !properties.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                Text("Detalhes").font(.title2.weight(.bold))
                CubbiCard {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(properties, id: \.id) { property in
                            VStack(alignment: .leading, spacing: 3) {
                                Text(property.label).font(.caption)
                                    .foregroundStyle(CubbiColors.secondaryForeground)
                                Text(property.value).font(.body.weight(.semibold))
                            }
                            if property.id != properties.last?.id { Divider() }
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder private func remindersSection(_ details: NodeDetails) -> some View {
        let reminders = details.reminders.filter { $0["status"]?.stringValue == "active" }
        if !reminders.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                Text("Lembretes").font(.title2.weight(.bold))
                ForEach(reminders.compactMap(DisplayedReminder.init), id: \.id) { reminder in
                    CubbiCard {
                        HStack {
                            Image(systemName: "bell")
                            VStack(alignment: .leading) {
                                Text(reminder.label).font(.body.weight(.semibold))
                                Text(reminder.date).font(.caption).foregroundStyle(CubbiColors.secondaryForeground)
                            }
                        }
                    }
                }
            }
        }
    }

    private func historySection(_ details: NodeDetails) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Histórico").font(.title2.weight(.bold))
            CubbiCard {
                VStack(alignment: .leading, spacing: 12) {
                    ForEach(details.history, id: \.id) { move in
                        VStack(alignment: .leading, spacing: 3) {
                            Text("Movido para \(move.toParent?.title ?? String(localized: "fora do ambiente"))")
                                .font(.body)
                            Text(InventoryDates.display(move.movedAt))
                                .font(.caption)
                                .foregroundStyle(CubbiColors.secondaryForeground)
                        }
                        Divider()
                    }
                    let origin = details.history.isEmpty ? details.path.last(where: { $0.id == details.node.parentId })?.title : details.history.last?.fromParent?.title
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Criado em \(origin ?? String(localized: "fora do ambiente"))")
                        Text(InventoryDates.display(details.node.createdAt))
                            .font(.caption)
                            .foregroundStyle(CubbiColors.secondaryForeground)
                    }
                }
            }
        }
    }

    private func refresh() {
        Task { await model.load() }
    }

    private func move(to parentID: String) async {
        guard !pending else { return }
        pending = true
        defer { pending = false }
        do {
            _ = try await repository.move(id: id, input: MoveNodeInput(parentId: parentID))
            CubbiHaptics.success()
            await model.load()
        } catch {
            mutationError = String(localized: "Não foi possível mover. Confira a conexão e o destino.")
        }
    }

    private func delete() async {
        guard !pending else { return }
        pending = true
        defer { pending = false }
        do {
            try await repository.delete(id: id)
            CubbiHaptics.success()
            dismiss()
        } catch {
            mutationError = String(localized: "Não foi possível excluir.")
        }
    }
}

@MainActor
private final class NodeDetailModel: ObservableObject {
    @Published private(set) var details: NodeDetails?
    @Published private(set) var children: [NodeListItem]?
    @Published private(set) var detailsError: String?
    @Published private(set) var childrenError: String?
    private let id: String
    private let repository: NodeRepository
    private var detailsRequest = UUID()
    private var childrenRequest = UUID()

    init(id: String, repository: NodeRepository) {
        self.id = id
        self.repository = repository
    }

    func load() async {
        if (try? await repository.ownsLocalNode(id)) == true {
            async let details: Void = loadDetails()
            async let children: Void = loadChildren()
            _ = await (details, children)
        } else {
            await loadDetails()
            guard details != nil, !Task.isCancelled else { return }
            await loadChildren()
        }
    }

    func loadDetails() async {
        let request = UUID()
        detailsRequest = request
        detailsError = nil
        do {
            let cached = try await repository.localDetails(for: id)
            guard !Task.isCancelled, request == detailsRequest else { return }
            details = cached
        } catch {
            guard !Task.isCancelled, request == detailsRequest else { return }
        }
        do {
            let refreshed = try await repository.refreshDetails(for: id)
            guard !Task.isCancelled, request == detailsRequest else { return }
            details = refreshed
        } catch {
            guard !Task.isCancelled, request == detailsRequest else { return }
            if isAccessFailure(error) { revokeDisplay(); return }
            if let refreshedCache = try? await repository.localDetails(for: id) {
                details = refreshedCache
            } else {
                details = nil
            }
            detailsError = String(localized: "Não foi possível atualizar este item.")
        }
    }

    func loadChildren() async {
        let request = UUID()
        childrenRequest = request
        childrenError = nil
        do {
            let local = try await repository.localChildren(of: id)
            let status = try await repository.scopeStatus(parentId: id)
            guard !Task.isCancelled, request == childrenRequest else { return }
            if !local.isEmpty || status != nil { children = local } else { children = nil }
        } catch {
            guard !Task.isCancelled, request == childrenRequest else { return }
        }
        do {
            let refreshed = try await repository.refreshChildren(of: id)
            guard !Task.isCancelled, request == childrenRequest else { return }
            children = refreshed
        } catch {
            guard !Task.isCancelled, request == childrenRequest else { return }
            if isAccessFailure(error) { revokeDisplay(); return }
            children = try? await repository.localChildren(of: id)
            childrenError = String(localized: "Não foi possível atualizar os itens guardados.")
        }
    }

    private func isAccessFailure(_ error: Error) -> Bool {
        if let api = error as? APIError, [401, 403, 404].contains(api.statusCode) { return true }
        if let repository = error as? NodeRepositoryError, [.closed, .accountChanged, .accessDenied].contains(repository) { return true }
        return false
    }

    private func revokeDisplay() {
        detailsRequest = UUID()
        childrenRequest = UUID()
        details = nil
        children = nil
        detailsError = String(localized: "Este item não está mais disponível.")
        childrenError = detailsError
    }
}

enum InventoryDates {
    static func parse(_ value: String) -> Date? {
        let withFraction = ISO8601DateFormatter()
        withFraction.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return withFraction.date(from: value) ?? ISO8601DateFormatter().date(from: value)
    }

    static func display(_ value: String) -> String {
        if let date = parse(value) { return date.formatted(date: .abbreviated, time: .shortened) }
        let components = value.split(separator: "-").compactMap { Int($0) }
        if components.count == 3,
           let date = Calendar.current.date(from: DateComponents(year: components[0], month: components[1], day: components[2])) {
            return date.formatted(date: .abbreviated, time: .omitted)
        }
        return value
    }
}

private struct DisplayedProperty {
    let id: String
    let label: String
    let value: String

    init?(_ json: JSONValue) {
        guard let id = json["id"]?.stringValue,
              let kind = json["kind"]?.stringValue,
              let raw = json["value"],
              let type = raw["type"]?.stringValue else { return nil }
        self.id = id
        self.label = json["label"]?.stringValue ?? Self.kindLabel(kind)
        switch type {
        case "text": value = raw["text"]?.stringValue ?? ""
        case "list": value = raw["selected"]?.stringValue ?? "—"
        case "boolean":
            if raw["checked"] == .bool(true) { value = String(localized: "Sim") }
            else { value = String(localized: "Não") }
        case "date": value = InventoryDates.display(raw["date"]?.stringValue ?? "")
        case "number": value = Self.number(raw["number"])
        case "money":
            if let amount = Self.numeric(raw["amountCents"]) {
                value = (amount / 100).formatted(.currency(code: "BRL"))
            } else { value = "—" }
        case "quantity", "weight":
            value = Self.number(raw["amount"]) + " " + (raw["unit"]?.stringValue ?? "")
        case "dimensions":
            value = ["width", "height", "depth"].map { Self.number(raw[$0]) }.joined(separator: " × ") + " " + (raw["unit"]?.stringValue ?? "")
        case "condition":
            value = Self.conditionLabel(raw["condition"]?.stringValue)
        default: return nil
        }
    }

    private static func numeric(_ value: JSONValue?) -> Double? {
        switch value {
        case .integer(let number): return Double(number)
        case .number(let number): return number
        default: return nil
        }
    }

    private static func number(_ value: JSONValue?) -> String {
        numeric(value)?.formatted(.number.precision(.fractionLength(0...3))) ?? "—"
    }

    private static func conditionLabel(_ value: String?) -> String {
        switch value {
        case "new": return String(localized: "Novo")
        case "excellent": return String(localized: "Excelente")
        case "good": return String(localized: "Bom")
        case "used": return String(localized: "Usado")
        case "damaged": return String(localized: "Danificado")
        default: return "—"
        }
    }

    private static func kindLabel(_ kind: String) -> String {
        switch kind {
        case "quantity": return String(localized: "Quantidade")
        case "dimensions": return String(localized: "Dimensões")
        case "weight": return String(localized: "Peso")
        case "price": return String(localized: "Preço")
        case "brand": return String(localized: "Marca")
        case "model": return String(localized: "Modelo")
        case "purchase-date": return String(localized: "Data da compra")
        case "warranty": return String(localized: "Garantia")
        case "expiry": return String(localized: "Validade")
        case "color": return String(localized: "Cor")
        case "condition": return String(localized: "Condição")
        default: return kind
        }
    }
}

private struct DisplayedReminder {
    let id: String
    let label: String
    let date: String

    init?(_ json: JSONValue) {
        guard let id = json["id"]?.stringValue,
              let kind = json["kind"]?.stringValue,
              let time = json["nextTriggerAt"]?.stringValue ?? json["scheduledAt"]?.stringValue else { return nil }
        self.id = id
        self.date = InventoryDates.display(time)
        switch kind {
        case "confirm": label = String(localized: "Confirmar localização")
        case "return": label = String(localized: "Devolver item")
        case "expiry": label = String(localized: "Validade")
        case "warranty": label = String(localized: "Garantia")
        default: label = kind
        }
    }
}
