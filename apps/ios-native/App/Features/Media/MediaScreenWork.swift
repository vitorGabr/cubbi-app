import SwiftUI

@MainActor
final class MediaScreenWork: ObservableObject {
    @Published private(set) var running = false
    private var task: Task<Void, Never>?
    private var operationID: UUID?

    deinit { task?.cancel() }

    @discardableResult
    func start(_ operation: @escaping @MainActor () async -> Void) -> Bool {
        guard task == nil else { return false }
        let id = UUID()
        operationID = id
        running = true

        task = Task { @MainActor [weak self] in
            await operation()
            guard let self, self.operationID == id else { return }
            self.task = nil
            self.operationID = nil
            self.running = false
        }
        return true
    }

    @discardableResult
    func cancel() -> Bool {
        guard let task else { return false }
        task.cancel()
        return true
    }
}
