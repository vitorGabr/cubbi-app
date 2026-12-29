import Foundation
import SwiftUI
import UIKit
import UserNotifications

enum NativePushState: Equatable {
    case requiresExpoCompatibility
    case permissionDenied
    case requestingRegistration
    case deviceTokenAvailable
    case registrationFailed
}

@MainActor
final class CubbiNotificationDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate, ObservableObject {
    @Published private(set) var registrationState: NativePushState = .requiresExpoCompatibility
    @Published private(set) var pendingNodeID: String?
    private var rawDeviceToken: Data?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func requestNativeRegistration(verifiedExpoCompatibility: Bool) async {
        guard verifiedExpoCompatibility else {
            registrationState = .requiresExpoCompatibility
            return
        }
        do {
            let center = UNUserNotificationCenter.current()
            let current = await center.notificationSettings()
            let granted: Bool
            switch current.authorizationStatus {
            case .authorized, .provisional, .ephemeral: granted = true
            case .notDetermined:
                granted = try await center.requestAuthorization(options: [.alert, .sound, .badge])
            default: granted = false
            }
            guard granted else {
                registrationState = .permissionDenied
                return
            }
            registrationState = .requestingRegistration
            UIApplication.shared.registerForRemoteNotifications()
        } catch {
            registrationState = .registrationFailed
        }
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        rawDeviceToken = deviceToken
        registrationState = .deviceTokenAvailable
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: any Error) {
        rawDeviceToken = nil
        registrationState = .registrationFailed
    }

    func takeNativeToken() -> Data? {
        defer { rawDeviceToken = nil }
        return rawDeviceToken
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
        completionHandler([.banner, .list, .sound])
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
