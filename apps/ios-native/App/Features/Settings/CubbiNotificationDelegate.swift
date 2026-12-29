import CubbiCore
import Foundation
import SwiftUI
import UIKit
import UserNotifications

enum NativePushState: Equatable {
    case requiresExpoCompatibility
    case inactive
    case permissionDenied
    case requestingRegistration
    case registeringWithBroker
    case backendRegistrationConfirmed
    case revocationUnconfirmed
    case registrationFailed
}

@MainActor
final class CubbiNotificationDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate, ObservableObject {
    private struct ActiveRegistration: Equatable {
        let scope: PushAccountScope
        let language: AppLanguage
    }

    @Published private(set) var registrationState: NativePushState = .requiresExpoCompatibility
    @Published private(set) var pendingNodeID: String?
    private var activeRegistration: ActiveRegistration?
    private var coordinator: ExpoPushRegistrationCoordinator?
    private var rawDeviceToken: Data?
    private var submission: Task<Void, Never>?
    private var revocationScope: PushAccountScope?
    private var activationRevision: UInt64 = 0

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func activate(api: APIClient, accountID: String, generation: UInt64, language: AppLanguage) async {
        guard let compatibility = ExpoPushAppConfiguration.verifiedCompatibility() else {
            if activeRegistration != nil { deactivateWithoutRevocation() }
            registrationState = .requiresExpoCompatibility
            return
        }
        let scope = PushAccountScope(accountID: accountID, generation: generation)
        guard revocationScope != scope else { return }
        let next = ActiveRegistration(scope: scope, language: language)
        if let previous = activeRegistration, previous.scope != scope {
            deactivateWithoutRevocation()
        }
        activationRevision &+= 1
        let revision = activationRevision
        if coordinator == nil {
            coordinator = ExpoPushRegistrationCoordinator(api: api, compatibility: compatibility)
        }
        guard let coordinator else { return }
        do {
            try await coordinator.prepareActivation(scope: scope)
            guard !Task.isCancelled, revocationScope != scope, activationRevision == revision else { return }
            activeRegistration = next
            try await requestNativeRegistration(registration: next)
        } catch is CancellationError {
            return
        } catch let issue as PushCompatibilityError {
            guard activationRevision == revision, !Task.isCancelled else { return }
            disableNativeReceiving()
            UIApplication.shared.unregisterForRemoteNotifications()
            registrationState = issue == .priorAccountUnrevoked || issue == .registrationUncertain
                ? .revocationUnconfirmed : .registrationFailed
        } catch {
            guard activationRevision == revision, !Task.isCancelled else { return }
            disableNativeReceiving()
            registrationState = .registrationFailed
        }
    }

    func revokeBeforeSignOut(api: APIClient, accountID: String, generation: UInt64) async throws {
        let scope = PushAccountScope(accountID: accountID, generation: generation)
        activationRevision &+= 1
        revocationScope = scope
        defer { if revocationScope == scope { revocationScope = nil } }
        disableNativeReceiving()
        pendingNodeID = nil
        guard let compatibility = ExpoPushAppConfiguration.verifiedCompatibility() else {
            registrationState = .requiresExpoCompatibility
            return
        }
        UIApplication.shared.unregisterForRemoteNotifications()
        if coordinator == nil {
            coordinator = ExpoPushRegistrationCoordinator(api: api, compatibility: compatibility)
        }
        guard let coordinator else { return }
        do {
            try await coordinator.revokeBeforeSignOut(scope: scope)
            registrationState = .inactive
        } catch {
            registrationState = .revocationUnconfirmed
            throw error
        }
    }

    func deactivateWithoutRevocation() {
        activationRevision &+= 1
        if let scope = activeRegistration?.scope, let coordinator {
            Task { await coordinator.deactivateWithoutRevocation(scope: scope) }
        }
        disableNativeReceiving()
        pendingNodeID = nil
        if registrationState != .requiresExpoCompatibility && registrationState != .revocationUnconfirmed {
            registrationState = .inactive
        }
    }

    private func requestNativeRegistration(registration: ActiveRegistration) async throws {
        let center = UNUserNotificationCenter.current()
        let current = await center.notificationSettings()
        let granted: Bool
        switch current.authorizationStatus {
        case .authorized, .provisional, .ephemeral: granted = true
        case .notDetermined:
            granted = try await center.requestAuthorization(options: [.alert, .sound, .badge])
        default: granted = false
        }
        guard activeRegistration == registration, !Task.isCancelled, revocationScope != registration.scope else { return }
        guard granted else {
            disableNativeReceiving()
            registrationState = .permissionDenied
            return
        }
        if registrationState != .backendRegistrationConfirmed {
            registrationState = .requestingRegistration
        }
        if let token = rawDeviceToken { submit(token: token, registration: registration) }
        UIApplication.shared.registerForRemoteNotifications()
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        guard let activeRegistration, revocationScope != activeRegistration.scope else {
            application.unregisterForRemoteNotifications()
            return
        }
        rawDeviceToken = deviceToken
        submit(token: deviceToken, registration: activeRegistration)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: any Error) {
        guard activeRegistration != nil else { return }
        disableNativeReceiving()
        registrationState = .registrationFailed
    }

    private func submit(token: Data, registration: ActiveRegistration) {
        guard let coordinator, !token.isEmpty else { return }
        submission?.cancel()
        registrationState = .registeringWithBroker
        submission = Task { [weak self] in
            do {
                _ = try await coordinator.synchronize(nativeToken: token, scope: registration.scope, language: registration.language)
                guard let self, !Task.isCancelled, self.activeRegistration == registration,
                      self.rawDeviceToken == token, self.revocationScope != registration.scope else { return }
                self.registrationState = .backendRegistrationConfirmed
            } catch is CancellationError {
                return
            } catch let error as PushCompatibilityError {
                guard let self, !Task.isCancelled, self.activeRegistration == registration,
                      self.rawDeviceToken == token else { return }
                self.disableNativeReceiving()
                self.registrationState = error == .registrationUncertain || error == .priorAccountUnrevoked
                    ? .revocationUnconfirmed : .registrationFailed
            } catch {
                guard let self, !Task.isCancelled, self.activeRegistration == registration,
                      self.rawDeviceToken == token else { return }
                self.disableNativeReceiving()
                self.registrationState = .registrationFailed
            }
        }
    }

    private func disableNativeReceiving() {
        let shouldUnregister = activeRegistration != nil || rawDeviceToken != nil
        activeRegistration = nil
        rawDeviceToken = nil
        submission?.cancel()
        submission = nil
        if shouldUnregister { UIApplication.shared.unregisterForRemoteNotifications() }
    }

    func consumeNodeID(expected: String) -> Bool {
        guard pendingNodeID == expected else { return false }
        pendingNodeID = nil
        return true
    }

    func discardPendingNotification() {
        pendingNodeID = nil
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping @Sendable (UNNotificationPresentationOptions) -> Void
    ) {
        Task { @MainActor [weak self] in
            guard self?.registrationState == .backendRegistrationConfirmed, self?.activeRegistration != nil else {
                completionHandler([])
                return
            }
            completionHandler([.banner, .list, .sound])
        }
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping @Sendable () -> Void
    ) {
        let nodeID = response.notification.request.content.userInfo["nodeId"] as? String
        if let nodeID, !nodeID.isEmpty, nodeID.utf8.count <= 255 {
            Task { @MainActor [weak self] in self?.pendingNodeID = nodeID }
        }
        completionHandler()
    }
}
