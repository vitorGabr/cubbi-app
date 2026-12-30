import CubbiCore
import SwiftUI

@MainActor
final class AssistantViewModel: ObservableObject {
    @Published private(set) var messages: [AssistantMessage] = []
    @Published private(set) var processing: AssistantStatus = .thinking
    @Published private(set) var pending = false
    @Published private(set) var failed = false
    @Published private(set) var found = false
    @Published private(set) var suggestions: [String] = []
    @Published var input = ""

    private let api: APIClient
    private let accountID: String
    private let generation: UInt64
    private let service: AssistantService
    private var task: Task<Void, Never>?
    private var reactionTask: Task<Void, Never>?
    private var runID: UUID?

    init(api: APIClient, accountID: String, expectedGeneration: UInt64) {
        self.api = api
        self.accountID = accountID
        self.generation = expectedGeneration
        self.service = .init(api: api, accountID: accountID, expectedGeneration: expectedGeneration)
        self.suggestions = Self.defaultSuggestions
    }

    var canSend: Bool { !pending && AssistantHistory.prompt(input) != nil }
    var pose: String {
        if pending {
            switch processing {
            case .thinking: return "piscando"
            case .searching, .finished: return "procurando"
            case .answering: return "neutro"
            }
        }
        if failed { return "alerta" }
        if found { return "achou" }
        if !input.isEmpty { return "ouvindo" }
        return messages.isEmpty ? "oi" : "neutro"
    }

    func loadSuggestions() async {
        do {
            try await api.validateSession(accountID: accountID, generation: generation)
            async let roots = api.request(.get, path: "/nodes/roots", as: [NodeListItem].self, expectedGeneration: generation)
            async let recent = api.request(.get, path: "/nodes/recent", query: [.init(name: "limit", value: "100")], as: [NodeListItem].self, expectedGeneration: generation)
            let places = (try? await roots) ?? []
            let items = (try? await recent) ?? []
            try await api.validateSession(accountID: accountID, generation: generation)
            try Task.checkCancellation()
            var result: [String] = []
            if let item = items.first(where: { $0.parentId != nil }) { result.append("Onde está \(item.title)?") }
            if let place = places.first { result.append("O que tem guardado em \(place.title)?") }
            result.append(Self.defaultSuggestions[0])
            if let place = places.first(where: { $0.title != places.first?.title }) { result.append("Como posso organizar \(place.title)?") }
            result.append(Self.defaultSuggestions[1])
            suggestions = Array(result.prefix(4))
        } catch { }
    }

    func send(_ text: String? = nil) {
        guard !pending, let prompt = AssistantHistory.prompt(text ?? input) else { return }
        if failed, let lastUser = messages.lastIndex(where: { $0.role == .user }) { messages.removeSubrange(lastUser...) }
        messages.append(.init(role: .user, text: prompt))
        if messages.count > 49 { messages = Array(messages.suffix(49)) }
        input = ""
        CubbiHaptics.tap()
        begin()
    }

    func retry() {
        guard failed, !pending, messages.last?.role == .user else { return }
        begin()
    }

    func clear() {
        cancel()
        messages.removeAll()
        input = ""
        failed = false
        found = false
    }

    func cancel() {
        runID = nil
        task?.cancel()
        task = nil
        reactionTask?.cancel()
        reactionTask = nil
        if pending {
            if messages.last?.role == .assistant { messages.removeLast() }
            pending = false
            failed = messages.last?.role == .user
        }
    }

    private func begin() {
        reactionTask?.cancel()
        found = false
        failed = false
        pending = true
        processing = .thinking
        let history = messages
        let identifier = UUID()
        runID = identifier
        task = Task { [weak self] in
            guard let self else { return }
            await self.consume(history: history, identifier: identifier)
        }
    }

    private func consume(history: [AssistantMessage], identifier: UUID) async {
        var completed = false
        var answer = AssistantMessage(role: .assistant)
        do {
            for try await event in service.stream(history) {
                guard runID == identifier else { return }
                try await api.validateSession(accountID: accountID, generation: generation)
                guard runID == identifier, !Task.isCancelled else { return }
                switch event {
                case .start(let id): if let id { answer.id = id }
                case .status(let value): processing = value
                case .textStart, .textEnd: break
                case .textDelta(_, let delta):
                    guard answer.text.utf8.count + delta.utf8.count <= 200_000 else { throw AssistantStreamError.failed }
                    answer.text += delta
                case .reference(let value):
                    if !answer.references.contains(where: { $0.id == value.id }) { answer.references.append(value) }
                    guard answer.references.count <= 100 else { throw AssistantStreamError.failed }
                case .finished: completed = true
                }
                if !answer.text.isEmpty || !answer.references.isEmpty { update(answer) }
            }
            guard completed else { throw AssistantStreamError.incomplete }
            try await api.validateSession(accountID: accountID, generation: generation)
            guard runID == identifier, !Task.isCancelled else { return }
            pending = false
            runID = nil
            found = !answer.references.isEmpty
            if found {
                CubbiHaptics.success()
                reactionTask = Task { [weak self] in
                    try? await Task.sleep(for: .seconds(2.6))
                    if !Task.isCancelled { self?.found = false }
                }
            }
        } catch {
            guard runID == identifier else { return }
            if messages.last?.role == .assistant { messages.removeLast() }
            pending = false
            failed = !Task.isCancelled
            runID = nil
            if (try? await api.validateSession(accountID: accountID, generation: generation)) == nil { messages.removeAll(); input = "" }
            if failed { CubbiHaptics.error() }
        }
    }

    private func update(_ answer: AssistantMessage) {
        if messages.last?.role == .assistant { messages[messages.count - 1] = answer }
        else { messages.append(answer) }
    }

    private static let defaultSuggestions = ["Onde guardei meus documentos?", "Me dá uma dica de organização"]
}

struct AssistantView: View {
    @StateObject private var model: AssistantViewModel
    @State private var nearBottom = true
    @State private var viewportHeight: CGFloat = 0
    @State private var confirmClear = false
    private let onOpenNode: (String) -> Void

    init(api: APIClient, accountID: String, expectedGeneration: UInt64, onOpenNode: @escaping (String) -> Void) {
        _model = StateObject(wrappedValue: AssistantViewModel(api: api, accountID: accountID, expectedGeneration: expectedGeneration))
        self.onOpenNode = onOpenNode
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 18) {
                    intro
                    ForEach(model.messages) { message in messageRow(message) }
                    if model.pending { processing }
                    if model.failed {
                        VStack(alignment: .leading, spacing: 10) {
                            Text("Não foi possível concluir a resposta. Tente novamente.").foregroundStyle(CubbiColors.destructive)
                            Button("Tentar de novo", action: model.retry).buttonStyle(.bordered)
                        }
                    }
                    Color.clear.frame(height: 1).id("assistant-bottom")
                        .background(GeometryReader { geometry in
                            Color.clear.preference(key: AssistantBottomKey.self, value: geometry.frame(in: .named("assistant-scroll")).maxY)
                        })
                }
                .padding(16)
            }
            .coordinateSpace(name: "assistant-scroll")
            .background(GeometryReader { geometry in
                Color.clear.onAppear { viewportHeight = geometry.size.height }.onChange(of: geometry.size.height) { viewportHeight = $0 }
            })
            .onPreferenceChange(AssistantBottomKey.self) { nearBottom = $0 < viewportHeight + 120 }
            .onChange(of: model.messages) { _ in if nearBottom { proxy.scrollTo("assistant-bottom", anchor: .bottom) } }
            .safeAreaInset(edge: .bottom) { composer { nearBottom = true; model.send(); proxy.scrollTo("assistant-bottom", anchor: .bottom) } }
        }
        .background(CubbiColors.background)
        .navigationTitle("Bibi")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { ToolbarItem(placement: .primaryAction) { Button { confirmClear = true } label: { Image(systemName: "square.and.pencil") }.accessibilityLabel("Nova conversa") } }
        .confirmationDialog("Nova conversa?", isPresented: $confirmClear, titleVisibility: .visible) {
            Button("Nova conversa", role: .destructive, action: model.clear)
            Button("Cancelar", role: .cancel) {}
        }
        .task { await model.loadSuggestions() }
        .onDisappear { model.cancel() }
    }

    private var intro: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 10) {
                Image("bibi-\(model.pose)").resizable().scaledToFit().frame(width: 62, height: 62).accessibilityHidden(true)
                Text("Oi! Eu sou a Bibi, sua assistente da casa. Me pergunta onde tá qualquer coisa, ou o que tem guardado em algum lugar.")
                    .padding(13).background(CubbiColors.accent, in: RoundedRectangle(cornerRadius: 18))
            }
            if model.messages.isEmpty {
                ForEach(model.suggestions, id: \.self) { suggestion in
                    Button { nearBottom = true; model.send(suggestion) } label: {
                        HStack { Text(suggestion).multilineTextAlignment(.leading); Spacer(); Image(systemName: "arrow.up.left") }
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                            .padding(.horizontal, 12)
                            .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 12))
                    }.buttonStyle(.plain)
                }
            }
        }
        .foregroundStyle(CubbiColors.foreground)
    }

    @ViewBuilder private func messageRow(_ message: AssistantMessage) -> some View {
        if message.role == .user {
            HStack { Spacer(minLength: 36); Text(message.text).padding(13).background(CubbiColors.primary, in: RoundedRectangle(cornerRadius: 18)).foregroundStyle(CubbiColors.primaryForeground) }
        } else {
            VStack(alignment: .leading, spacing: 8) {
                if !message.text.isEmpty { Text(message.text).textSelection(.enabled).padding(13).background(CubbiColors.accent, in: RoundedRectangle(cornerRadius: 18)) }
                ForEach(AssistantReference.primary(message.references)) { reference in
                    Button { onOpenNode(reference.id) } label: {
                        HStack(spacing: 12) {
                            Image(systemName: reference.isEnvironment ? "house" : "shippingbox").foregroundStyle(CubbiColors.primary)
                            VStack(alignment: .leading) {
                                Text(reference.title).font(.headline)
                                if !reference.location.isEmpty { Text(reference.location).font(.caption).foregroundStyle(CubbiColors.secondaryForeground) }
                            }
                            Spacer(); Image(systemName: "chevron.right")
                        }.padding(12).background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 12))
                    }.buttonStyle(.plain).accessibilityHint(reference.isEnvironment ? "Ver ambiente" : "Ver item")
                }
            }.foregroundStyle(CubbiColors.foreground)
        }
    }

    private var processing: some View {
        HStack(spacing: 8) {
            ProgressView()
            switch model.processing {
            case .thinking: Text("Pensando…")
            case .searching: Text("Procurando…")
            case .answering, .finished: Text("Respondendo…")
            }
        }.font(.footnote).foregroundStyle(CubbiColors.secondaryForeground)
    }

    private func composer(send: @escaping () -> Void) -> some View {
        HStack(alignment: .bottom, spacing: 8) {
            TextField("Pergunte à Bibi…", text: $model.input, axis: .vertical)
                .lineLimit(1...5).padding(12)
                .background(CubbiColors.inset, in: RoundedRectangle(cornerRadius: 20))
                .accessibilityIdentifier("assistant.prompt")
            Button(action: send) {
                Image(systemName: "arrow.up.circle.fill").font(.system(size: 36)).frame(width: 44, height: 44)
            }.accessibilityLabel("Enviar pergunta").accessibilityIdentifier("assistant.send").disabled(!model.canSend)
        }.padding(12).background(.regularMaterial)
    }
}

private struct AssistantBottomKey: PreferenceKey {
    static let defaultValue: CGFloat = .zero
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}
