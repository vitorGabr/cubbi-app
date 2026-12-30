import Foundation

public enum AssistantRole: String, Codable, Sendable { case user, assistant }
public enum AssistantStatus: String, Codable, Sendable { case thinking, searching, answering, finished }

public struct AssistantReference: Codable, Equatable, Identifiable, Sendable {
    public let id: String
    public let title: String
    public let path: [NodePathItem]

    public init(id: String, title: String, path: [NodePathItem]) {
        self.id = id
        self.title = title
        self.path = path
    }

    public var location: String { path.dropLast().map(\.title).joined(separator: " › ") }
    public var isEnvironment: Bool { path.count <= 1 }

    public static func primary(_ references: [AssistantReference]) -> [AssistantReference] {
        let ancestors = Set(references.flatMap { $0.path.dropLast().map(\.id) })
        var seen: Set<String> = []
        return references.filter { !ancestors.contains($0.id) && seen.insert($0.id).inserted }
    }
}

public struct AssistantMessage: Equatable, Identifiable, Sendable {
    public var id: String
    public let role: AssistantRole
    public var text: String
    public var references: [AssistantReference]

    public init(id: String = UUID().uuidString, role: AssistantRole, text: String = "", references: [AssistantReference] = []) {
        self.id = id
        self.role = role
        self.text = text
        self.references = references
    }
}

public enum AssistantHistory {
    public static let maxPromptLength = 1_000
    public static let maxHistoryMessages = 7
    public static let maxHistoryText = 2_000
    public static let maxSerializedHistory = 24_000

    public static func prompt(_ text: String) -> String? {
        let value = text.trimmingCharacters(in: .whitespacesAndNewlines)
        return !value.isEmpty && value.utf16.count <= maxPromptLength ? value : nil
    }

    public static func requestBody(_ history: [AssistantMessage]) throws -> Data {
        var messages = history.suffix(maxHistoryMessages).map { message in
            WireMessage(id: message.id, role: message.role, parts: [.init(text: bounded(message.text, maxUTF16: maxHistoryText))])
        }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.withoutEscapingSlashes]
        while messages.count > 1 {
            let encoded = try encoder.encode(messages)
            if String(decoding: encoded, as: UTF8.self).utf16.count <= maxSerializedHistory { break }
            messages.removeFirst()
        }
        let body = try encoder.encode(Request(messages: messages))
        guard body.count <= 100_000 else { throw AssistantStreamError.invalidRequest }
        return body
    }

    private static func bounded(_ text: String, maxUTF16: Int) -> String {
        var output = ""
        var length = 0
        for char in text {
            let units = String(char).utf16.count
            guard length + units <= maxUTF16 else { break }
            output.append(char)
            length += units
        }
        return output
    }

    private struct TextPart: Encodable { let type = "text"; let text: String }
    private struct WireMessage: Encodable { let id: String; let role: AssistantRole; let parts: [TextPart] }
    private struct Request: Encodable { let messages: [WireMessage] }
}

public enum AssistantStreamEvent: Equatable, Sendable {
    case start(String?)
    case textStart(String)
    case textDelta(id: String, delta: String)
    case textEnd(String)
    case status(AssistantStatus)
    case reference(AssistantReference)
    case finished
}

public enum AssistantStreamError: Error, Equatable, Sendable {
    case invalidRequest, invalidResponse, malformedEvent, incomplete, failed, unauthorized
    case server(Int)
}

public struct AssistantSSEDecoder: Sendable {
    private var fields: [String] = []
    private var size = 0
    private var finished = false
    private var done = false
    private var textIDs: Set<String> = []

    public init() {}

    public var isDone: Bool { done }

    public mutating func accept(line rawLine: String) throws -> AssistantStreamEvent? {
        let line = rawLine.hasSuffix("\r") ? String(rawLine.dropLast()) : rawLine
        guard !line.isEmpty else { return try flush() }
        guard line.hasPrefix("data:") else { return nil }
        var value = String(line.dropFirst(5))
        if value.hasPrefix(" ") { value.removeFirst() }
        size += value.utf8.count
        guard size <= 1_048_576 else { throw AssistantStreamError.malformedEvent }
        fields.append(value)
        return nil
    }

    public mutating func finishInput() throws -> AssistantStreamEvent? {
        let last = try flush()
        guard finished else { throw AssistantStreamError.incomplete }
        return last
    }

    private mutating func flush() throws -> AssistantStreamEvent? {
        guard !fields.isEmpty else { return nil }
        let content = fields.joined(separator: "\n")
        fields.removeAll(keepingCapacity: true)
        size = 0
        if content == "[DONE]" {
            guard finished else { throw AssistantStreamError.incomplete }
            done = true
            return nil
        }
        guard !done, let data = content.data(using: .utf8) else { throw AssistantStreamError.malformedEvent }
        let envelope: Envelope
        do { envelope = try JSONDecoder().decode(Envelope.self, from: data) }
        catch { throw AssistantStreamError.malformedEvent }
        guard !finished else { throw AssistantStreamError.malformedEvent }
        switch envelope.type {
        case "start": return .start(envelope.messageId)
        case "text-start":
            guard let id = envelope.id, textIDs.insert(id).inserted else { throw AssistantStreamError.malformedEvent }
            return .textStart(id)
        case "text-delta":
            guard let id = envelope.id, textIDs.contains(id), let delta = envelope.delta else { throw AssistantStreamError.malformedEvent }
            return .textDelta(id: id, delta: delta)
        case "text-end":
            guard let id = envelope.id, textIDs.remove(id) != nil else { throw AssistantStreamError.malformedEvent }
            return .textEnd(id)
        case "data-status":
            guard let status = try? JSONDecoder().decode(StatusEnvelope.self, from: data).data else { throw AssistantStreamError.malformedEvent }
            return .status(status)
        case "data-reference":
            guard let reference = try? JSONDecoder().decode(ReferenceEnvelope.self, from: data).data else { throw AssistantStreamError.malformedEvent }
            return .reference(reference)
        case "finish":
            guard envelope.finishReason == "stop", textIDs.isEmpty else { throw AssistantStreamError.failed }
            finished = true
            return .finished
        case "error", "abort": throw AssistantStreamError.failed
        default: return nil
        }
    }

    private struct Envelope: Decodable {
        let type: String
        let messageId: String?
        let id: String?
        let delta: String?
        let finishReason: String?
    }
    private struct StatusEnvelope: Decodable { let data: AssistantStatus }
    private struct ReferenceEnvelope: Decodable { let data: AssistantReference }
}
