import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public enum APNSServiceEnvironment: String, Codable, Sendable {
    case development
    case production

    public var usesDevelopmentAPNS: Bool { self == .development }
}

public struct ExpoPushCompatibility: Equatable, Sendable {
    public static let cubbiApplicationID = "com.ondeta"
    public static let cubbiProjectID = "8bbad51b-65e6-4f3f-9212-019d0e81a167"
    public let applicationID: String
    public let projectID: String
    public let environment: APNSServiceEnvironment
    public let signingTeamID: String

    public init?(
        explicitlyEnabled: Bool, physicalDevice: Bool,
        applicationID: String, projectID: String, signingTeamID: String,
        environment: APNSServiceEnvironment, embeddedProfile: Data?,
        verifiedProductionStoreArchive: Bool, now: Date = Date()
    ) {
        guard explicitlyEnabled, physicalDevice, applicationID == Self.cubbiApplicationID,
              projectID.lowercased() == Self.cubbiProjectID,
              signingTeamID.utf8.count == 10, signingTeamID.utf8.allSatisfy({
                  (48...57).contains($0) || (65...90).contains($0)
              }) else { return nil }
        if let embeddedProfile {
            guard let evidence = APNSProvisioningEvidence.read(embeddedProfile),
                  evidence.environment == environment,
                  evidence.expiration > now,
                  evidence.teamID == signingTeamID,
                  evidence.applicationIdentifier == "\(signingTeamID).\(applicationID)" else { return nil }
        } else {
            guard environment == .production, verifiedProductionStoreArchive else { return nil }
        }
        self.applicationID = applicationID
        self.projectID = projectID.lowercased()
        self.environment = environment
        self.signingTeamID = signingTeamID
    }
}

public struct APNSProvisioningEvidence: Sendable, Equatable {
    public let applicationIdentifier: String
    public let teamID: String
    public let expiration: Date
    public let environment: APNSServiceEnvironment

    public static func read(_ data: Data) -> Self? {
        guard data.count <= 4 * 1_024 * 1_024,
              let start = data.range(of: Data("<?xml".utf8)),
              let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex),
              start.lowerBound < end.lowerBound else { return nil }
        let bytes = data[start.lowerBound..<end.upperBound]
        guard let plist = try? PropertyListSerialization.propertyList(from: Data(bytes), format: nil),
              let fields = plist as? [String: Any],
              let entitlements = fields["Entitlements"] as? [String: Any],
              let teams = fields["TeamIdentifier"] as? [String], teams.count == 1,
              let team = teams.first, let identifier = entitlements["application-identifier"] as? String,
              let expiration = fields["ExpirationDate"] as? Date,
              let rawEnvironment = entitlements["aps-environment"] as? String,
              let environment = APNSServiceEnvironment(rawValue: rawEnvironment) else { return nil }
        if let entitlementTeam = entitlements["com.apple.developer.team-identifier"] as? String,
           entitlementTeam != team { return nil }
        return .init(applicationIdentifier: identifier, teamID: team, expiration: expiration, environment: environment)
    }
}

public enum PushCompatibilityError: LocalizedError, Sendable, Equatable {
    case disabled
    case invalidNativeToken
    case invalidInstallationIdentity
    case invalidBrokerResponse
    case brokerRejected(status: Int)
    case unavailable
    case priorAccountUnrevoked
    case registrationUncertain
    case accountRetiring
    case unsafeRegistrationState

    public var errorDescription: String? {
        switch self {
        case .disabled: "Push compatibility is disabled"
        case .invalidNativeToken: "Invalid native device token"
        case .invalidInstallationIdentity: "Invalid installation identity"
        case .invalidBrokerResponse: "Invalid notification broker response"
        case .brokerRejected: "Notification broker rejected registration"
        case .unavailable: "Notification registration is unavailable"
        case .priorAccountUnrevoked: "A previous notification registration has not been removed"
        case .registrationUncertain: "Notification registration could not be confirmed"
        case .accountRetiring: "Notification registration is closing"
        case .unsafeRegistrationState: "Notification registration state could not be secured"
        }
    }
}

public protocol ExpoPushTokenIssuing: Sendable {
    func issue(nativeToken: Data, installationID: UUID) async throws -> ExpoPushToken
}

public struct ExpoPushTokenBroker: ExpoPushTokenIssuing, Sendable {
    private let compatibility: ExpoPushCompatibility
    private let transport: any HTTPTransport

    public init(compatibility: ExpoPushCompatibility, transport: any HTTPTransport = URLSessionTransport()) {
        self.compatibility = compatibility
        self.transport = transport
    }

    public func issue(nativeToken: Data, installationID: UUID) async throws -> ExpoPushToken {
        guard !nativeToken.isEmpty, nativeToken.count <= 256 else { throw PushCompatibilityError.invalidNativeToken }
        let hex = nativeToken.map { String(format: "%02x", Int($0)) }.joined()
        let payload = BrokerPayload(type: "apns", deviceId: installationID.uuidString.lowercased(),
                                    development: compatibility.environment.usesDevelopmentAPNS,
                                    appId: compatibility.applicationID, deviceToken: hex,
                                    projectId: compatibility.projectID)
        guard let endpoint = URL(string: "https://exp.host/--/api/v2/push/getExpoPushToken") else {
            throw PushCompatibilityError.unavailable
        }
        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.httpMethod = "POST"
        request.httpShouldHandleCookies = false
        request.httpBody = try JSONEncoder().encode(payload)
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        let response: HTTPResponse
        do {
            response = try await transport.send(request)
            try Task.checkCancellation()
        } catch is CancellationError {
            throw CancellationError()
        } catch {
            if Task.isCancelled { throw CancellationError() }
            throw PushCompatibilityError.unavailable
        }
        guard (200..<300).contains(response.statusCode) else {
            throw PushCompatibilityError.brokerRejected(status: response.statusCode)
        }
        guard let payload = try? JSONDecoder().decode(BrokerResponse.self, from: response.data),
              let token = ExpoPushToken(payload.data.expoPushToken) else {
            throw PushCompatibilityError.invalidBrokerResponse
        }
        return token
    }

    private struct BrokerPayload: Encodable {
        let type: String
        let deviceId: String
        let development: Bool
        let appId: String
        let deviceToken: String
        let projectId: String
    }

    private struct BrokerResponse: Decodable {
        struct Payload: Decodable { let expoPushToken: String }
        let data: Payload
    }
}
