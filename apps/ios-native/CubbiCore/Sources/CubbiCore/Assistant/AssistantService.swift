import Foundation

public struct AssistantService: Sendable {
    private let api: APIClient
    private let accountID: String
    private let expectedGeneration: UInt64

    public init(api: APIClient, accountID: String, expectedGeneration: UInt64) {
        self.api = api
        self.accountID = accountID
        self.expectedGeneration = expectedGeneration
    }

    public func stream(_ messages: [AssistantMessage]) -> AsyncThrowingStream<AssistantStreamEvent, Error> {
        AsyncThrowingStream(bufferingPolicy: .bufferingOldest(AssistantStreamReader.maxEvents)) { continuation in
            let task = Task {
                do {
                    try await perform(messages, continuation: continuation)
                    continuation.finish()
                } catch { continuation.finish(throwing: error) }
            }
            continuation.onTermination = { @Sendable _ in task.cancel() }
        }
    }

    private func perform(_ messages: [AssistantMessage], continuation: AsyncThrowingStream<AssistantStreamEvent, Error>.Continuation) async throws {
        let body = try AssistantHistory.requestBody(messages)
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.httpCookieStorage = nil
        config.urlCredentialStorage = nil
        config.timeoutIntervalForResource = 120
        config.urlCache = nil
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        let session = URLSession(configuration: config, delegate: RejectRedirects(), delegateQueue: nil)
        defer { session.invalidateAndCancel() }

        let request = try await api.assistantRequest(body: body, accountID: accountID, expectedGeneration: expectedGeneration)
        var (bytes, response) = try await session.bytes(for: request)
        try await validate()
        if (response as? HTTPURLResponse)?.statusCode == 401 {
            bytes.task.cancel()
            guard let recovered = try await api.refreshSession(), recovered.user.id == accountID else { throw AssistantStreamError.unauthorized }
            try await validate()
            let retry = try await api.assistantRequest(body: body, accountID: accountID, expectedGeneration: expectedGeneration)
            (bytes, response) = try await session.bytes(for: retry)
            try await validate()
        }
        guard let http = response as? HTTPURLResponse else { throw AssistantStreamError.invalidResponse }
        if http.statusCode == 401 {
            bytes.task.cancel()
            try await invalidateRejectedSession()
            throw AssistantStreamError.unauthorized
        }
        guard (200..<300).contains(http.statusCode) else { throw AssistantStreamError.server(http.statusCode) }
        guard http.value(forHTTPHeaderField: "Content-Type")?.lowercased().contains("text/event-stream") == true else { throw AssistantStreamError.invalidResponse }
        var reader = AssistantStreamReader()
        for try await byte in bytes {
            if byte == 10 || reader.receivedBytes.isMultiple(of: 4_096) { try await validate() }
            if let event = try reader.accept(byte) { try deliver(event, to: continuation) }
            if reader.isDone { break }
        }
        try await validate()
        for event in try reader.finishInput() { try deliver(event, to: continuation) }
    }

    private func deliver(_ event: AssistantStreamEvent, to continuation: AsyncThrowingStream<AssistantStreamEvent, Error>.Continuation) throws {
        switch continuation.yield(event) {
        case .enqueued: return
        case .dropped: throw AssistantStreamError.failed
        case .terminated: throw CancellationError()
        @unknown default: throw AssistantStreamError.failed
        }
    }

    func invalidateRejectedSession() async throws {
        try await validate()
        try await api.clearSession(ifGeneration: expectedGeneration)
    }

    private func validate() async throws {
        try Task.checkCancellation()
        try await api.validateSession(accountID: accountID, generation: expectedGeneration)
    }
}

struct AssistantStreamReader {
    static let maxBytes = 2 * 1_024 * 1_024
    static let maxEvents = 4_096
    private let byteLimit: Int
    private let eventLimit: Int
    private var decoder = AssistantSSEDecoder()
    private var line = Data()
    private var frameHasData = false
    private(set) var receivedBytes = 0
    private(set) var receivedEvents = 0

    init(byteLimit: Int = AssistantStreamReader.maxBytes, eventLimit: Int = AssistantStreamReader.maxEvents) {
        self.byteLimit = byteLimit
        self.eventLimit = eventLimit
    }

    var isDone: Bool { decoder.isDone }

    mutating func accept(_ byte: UInt8) throws -> AssistantStreamEvent? {
        guard !isDone else { return nil }
        guard receivedBytes < byteLimit else { throw AssistantStreamError.failed }
        receivedBytes += 1
        if byte == 10 {
            guard let text = String(data: line, encoding: .utf8) else { throw AssistantStreamError.malformedEvent }
            line.removeAll(keepingCapacity: true)
            return try acceptLine(text)
        }
        guard line.count < 1_048_576 else { throw AssistantStreamError.malformedEvent }
        line.append(byte)
        return nil
    }

    mutating func finishInput() throws -> [AssistantStreamEvent] {
        var events: [AssistantStreamEvent] = []
        if !line.isEmpty {
            guard let text = String(data: line, encoding: .utf8) else { throw AssistantStreamError.malformedEvent }
            line.removeAll(keepingCapacity: true)
            if let event = try acceptLine(text) { events.append(event) }
        }
        try completeFrameIfPresent()
        if let event = try decoder.finishInput() { events.append(event) }
        return events
    }

    private mutating func acceptLine(_ line: String) throws -> AssistantStreamEvent? {
        if line.hasPrefix("data:") { frameHasData = true }
        if line.isEmpty || line == "\r" { try completeFrameIfPresent() }
        return try decoder.accept(line: line)
    }

    private mutating func completeFrameIfPresent() throws {
        guard frameHasData else { return }
        guard receivedEvents < eventLimit else { throw AssistantStreamError.failed }
        receivedEvents += 1
        frameHasData = false
    }
}

private final class RejectRedirects: NSObject, URLSessionTaskDelegate, Sendable {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}
