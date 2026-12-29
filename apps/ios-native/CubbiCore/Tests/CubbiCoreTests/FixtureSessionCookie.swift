import Foundation

/// Synthetic Better Auth wire shape for isolated transport tests only.
/// The dummy HMAC is deliberately not a real server signature.
func fixtureSignedSessionCookie(_ token: String) -> String {
    token + "." + Data(repeating: 1, count: 32).base64EncodedString()
}
