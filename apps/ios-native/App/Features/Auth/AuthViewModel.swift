import AuthenticationServices
import CubbiCore
import Foundation
import SwiftUI
import UIKit

@MainActor
final class AuthViewModel: NSObject, ObservableObject, ASWebAuthenticationPresentationContextProviding {
    enum Phase: Equatable {
        case booting
        case signedOut
        case onboarding
        case signedIn
        case unavailable
    }

    enum Screen: Equatable {
        case welcome
        case signIn
        case verifyEmail
    }

    @Published private(set) var phase: Phase = .booting
    @Published private(set) var screen: Screen
    @Published private(set) var userID: String?
    @Published private(set) var userName = ""
    @Published private(set) var email = ""
    @Published private(set) var pending = false
    @Published private(set) var errorMessage: String?
    @Published private(set) var resendAvailableAt: Date?
    @Published private(set) var linkedCode = ""

    private let service: AuthService
    private let preferences: UserDefaults
    private var googleSession: ASWebAuthenticationSession?
    private var activeNonce: String?
    private var operationID: UUID?
    private var observationTask: Task<Void, Never>?
    private var validationTask: Task<Void, Never>?
    private var expiryTask: Task<Void, Never>?

    init(service: AuthService, preferences: UserDefaults = .standard) {
        self.service = service
        self.preferences = preferences
        self.screen = preferences.bool(forKey: "cubbi.native.welcomeSeen") ? .signIn : .welcome
        super.init()
    }

    deinit {
        observationTask?.cancel()
        validationTask?.cancel()
    }

    func restore() async {
        guard let operation = begin() else { return }
        phase = .booting
        defer { finish(operation) }
        do {
            let restored = try await service.restoreSession()
            apply(restored)
            startObservingSessions()
            if restored != nil { startBackgroundValidation() }
        } catch is CancellationError {
            phase = .unavailable
        } catch {
            #if DEBUG
            if ProcessInfo.processInfo.environment["CUBBI_API_URL"] == "https://127.0.0.1:9" {
                if let keychainError = error as? KeychainStoreError {
                    print("CUBBI_RESTORE_DIAGNOSTIC: Keychain status \(keychainError.status)")
                } else {
                    print("CUBBI_RESTORE_DIAGNOSTIC: " + String(reflecting: type(of: error)))
                }
            }
            #endif
            errorMessage = CubbiLocalization.text("Não foi possível restaurar sua sessão.")
            phase = .unavailable
        }
    }

    func refreshSession() async {
        guard let expectedUserID = userID, !pending else { return }
        do {
            let refreshed = try await service.refreshSession()
            if !Task.isCancelled, userID == expectedUserID { apply(refreshed) }
        } catch {
            guard !Task.isCancelled else { return }
            if await service.session() == nil, userID == expectedUserID { apply(nil) }
        }
    }

    private func startBackgroundValidation() {
        validationTask?.cancel()
        validationTask = Task { [weak self] in
            guard let self else { return }
            await self.refreshSessionWhenIdle()
        }
    }

    private func refreshSessionWhenIdle() async {
        while pending && !Task.isCancelled {
            try? await Task.sleep(nanoseconds: 25_000_000)
        }
        guard !Task.isCancelled else { return }
        await refreshSession()
    }

    private func startObservingSessions() {
        guard observationTask == nil else { return }
        let service = service
        observationTask = Task { [weak self, service] in
            let stream = await service.sessionChanges()
            for await _ in stream {
                if Task.isCancelled { return }
                guard let self else { return }
                let current = await service.session()
                if let current {
                    self.apply(current)
                } else if self.userID != nil {
                    self.apply(nil)
                }
            }
        }
    }

    func finishWelcome() {
        preferences.set(true, forKey: "cubbi.native.welcomeSeen")
        screen = .signIn
    }

    func leaveVerification() {
        guard !pending else { return }
        clearError()
        linkedCode = ""
        screen = .signIn
    }

    func requestOTP(email input: String, resending: Bool = false) async {
        let address = input.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard Self.isEmail(address) else {
            errorMessage = CubbiLocalization.text("Informe um e-mail válido.")
            return
        }
        if resending, let date = resendAvailableAt, date > .now { return }
        guard let operation = begin() else { return }
        defer { finish(operation) }
        do {
            try await service.requestOTP(email: address)
            email = address
            linkedCode = ""
            resendAvailableAt = Date().addingTimeInterval(60)
            screen = .verifyEmail
            CubbiHaptics.success()
        } catch is CancellationError {
        } catch {
            showFailure(CubbiLocalization.text("Não foi possível enviar o código. Tente novamente."))
        }
    }

    func verifyOTP(_ code: String) async {
        guard phase == .signedOut, Self.isCode(code) else { return }
        guard let operation = begin() else { return }
        defer { finish(operation) }
        do {
            apply(try await service.verifyOTP(email: email, code: code))
            CubbiHaptics.success()
        } catch is CancellationError {
        } catch {
            showFailure(CubbiLocalization.text("Código inválido, expirado ou conexão indisponível. Tente novamente."))
        }
    }

    func handleEmailLink(email address: String, code: String) async {
        guard phase == .signedOut, Self.isEmail(address), Self.isCode(code), !pending else { return }
        finishWelcome()
        email = address
        linkedCode = code
        screen = .verifyEmail
        await verifyOTP(code)
    }

    func updateName(_ input: String) async {
        let name = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard name.count >= 2 else {
            errorMessage = CubbiLocalization.text("Informe seu nome.")
            return
        }
        guard let operation = begin() else { return }
        defer { finish(operation) }
        do {
            apply(try await service.updateName(name))
            CubbiHaptics.success()
        } catch is CancellationError {
        } catch {
            showFailure(CubbiLocalization.text("Não foi possível salvar o nome. Tente novamente."))
        }
    }

    func signOut() async {
        guard let operation = begin() else { return }
        defer { finish(operation) }
        do {
            try await service.signOut()
            apply(nil)
        } catch {
            if await service.session() == nil {
                apply(nil)
                showFailure(CubbiLocalization.text("Sua sessão foi encerrada neste aparelho; não foi possível confirmar o encerramento no servidor."))
            } else {
                showFailure(CubbiLocalization.text("Não foi possível sair. Tente novamente."))
            }
        }
    }

    func prepareApple(_ request: ASAuthorizationAppleIDRequest) {
        let nonce = UUID().uuidString
        activeNonce = nonce
        request.requestedScopes = [.fullName, .email]
        request.nonce = nonce
    }

    func finishApple(_ result: Result<ASAuthorization, Error>) async {
        let nonce = activeNonce
        activeNonce = nil
        switch result {
        case .failure(let error):
            if (error as? ASAuthorizationError)?.code != .canceled {
                showFailure(CubbiLocalization.text("Não foi possível entrar com Apple."))
            }
        case .success(let authorization):
            guard let nonce,
                  let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
                  let identityData = credential.identityToken,
                  let token = String(data: identityData, encoding: .utf8),
                  let codeData = credential.authorizationCode,
                  let code = String(data: codeData, encoding: .utf8),
                  let operation = begin() else {
                showFailure(CubbiLocalization.text("A Apple não retornou os dados da autenticação."))
                return
            }
            defer { finish(operation) }
            do {
                let session = try await service.signInWithApple(
                    identityToken: token,
                    authorizationCode: code,
                    nonce: nonce,
                    firstName: credential.fullName?.givenName,
                    lastName: credential.fullName?.familyName
                )
                apply(session)
                CubbiHaptics.success()
            } catch is CancellationError {
            } catch {
                showFailure(CubbiLocalization.text("Não foi possível entrar com Apple."))
            }
        }
    }

    func signInWithGoogle() async {
        guard let operation = begin() else { return }
        do {
            let request = try await service.beginGoogleSignIn()
            googleSession = ASWebAuthenticationSession(url: request.authorizationURL, callbackURLScheme: "ondetaapp") { [weak self] callback, error in
                Task { @MainActor in
                    guard let self else { return }
                    defer {
                        self.googleSession = nil
                        self.finish(operation)
                    }
                    guard self.operationID == operation else {
                        await self.service.cancelSignIn(generation: request.generation)
                        return
                    }
                    if let callback {
                        do {
                            let session = try await self.service.completeGoogleSignIn(callbackURL: callback, generation: request.generation)
                            self.apply(session)
                            CubbiHaptics.success()
                        } catch {
                            self.showFailure(CubbiLocalization.text("Não foi possível entrar com Google."))
                        }
                    } else {
                        await self.service.cancelSignIn(generation: request.generation)
                        if (error as? ASWebAuthenticationSessionError)?.code != .canceledLogin {
                            self.showFailure(CubbiLocalization.text("Não foi possível entrar com Google."))
                        }
                    }
                }
            }
            googleSession?.presentationContextProvider = self
            if googleSession?.start() != true {
                googleSession = nil
                await service.cancelSignIn(generation: request.generation)
                finish(operation)
                showFailure(CubbiLocalization.text("Não foi possível abrir a autenticação."))
            }
        } catch {
            finish(operation)
            showFailure(CubbiLocalization.text("Não foi possível entrar com Google."))
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.first(where: { $0.activationState == .foregroundActive })?.windows.first(where: \.isKeyWindow)
            ?? scenes.flatMap(\.windows).first(where: \.isKeyWindow)
            ?? ASPresentationAnchor()
    }

    func clearError() {
        errorMessage = nil
    }

    private func begin() -> UUID? {
        guard !pending else { return nil }
        let operation = UUID()
        operationID = operation
        pending = true
        clearError()
        return operation
    }

    private func finish(_ operation: UUID) {
        guard operationID == operation else { return }
        operationID = nil
        pending = false
    }

    private func apply(_ candidate: AuthSession?) {
        let session = candidate.flatMap { $0.isValid() ? $0 : nil }
        expiryTask?.cancel()
        userID = session?.user.id
        userName = session?.user.name ?? ""
        if let session {
            email = session.user.email
            phase = session.user.name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? .onboarding : .signedIn
            finishWelcome()
            monitorExpiration(session)
        } else {
            email = ""
            linkedCode = ""
            resendAvailableAt = nil
            screen = preferences.bool(forKey: "cubbi.native.welcomeSeen") ? .signIn : .welcome
            phase = .signedOut
        }
    }

    private func monitorExpiration(_ session: AuthSession) {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let fractional = formatter.date(from: session.session.expiresAt)
        formatter.formatOptions = [.withInternetDateTime]
        guard let expiresAt = fractional ?? formatter.date(from: session.session.expiresAt) else { return }
        let service = service
        expiryTask = Task { [weak self, service] in
            while !Task.isCancelled {
                let seconds = expiresAt.timeIntervalSinceNow
                if seconds <= 0 {
                    let current = await service.session()
                    if !Task.isCancelled { self?.apply(current) }
                    return
                }
                do {
                    try await Task.sleep(nanoseconds: UInt64(min(seconds, 3_600) * 1_000_000_000))
                } catch {
                    return
                }
            }
        }
    }

    private func showFailure(_ message: String) {
        errorMessage = message
        CubbiHaptics.error()
    }

    private static func isEmail(_ input: String) -> Bool {
        input.range(of: #"^[^\s@]+@[^\s@]+\.[^\s@]+$"#, options: .regularExpression) != nil
    }

    private static func isCode(_ input: String) -> Bool {
        input.utf8.count == 6 && input.utf8.allSatisfy { (48...57).contains($0) }
    }
}
