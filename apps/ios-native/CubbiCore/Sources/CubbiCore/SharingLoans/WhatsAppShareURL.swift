import Foundation

public enum WhatsAppShareURL {
    /// Encode user content as a single query value, never as an additional parameter.
    public static func make(message: String) -> URL? {
        let unreserved = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
        guard !message.isEmpty, let encoded = message.addingPercentEncoding(withAllowedCharacters: unreserved) else { return nil }
        return URL(string: "whatsapp://send?text=" + encoded)
    }
}
