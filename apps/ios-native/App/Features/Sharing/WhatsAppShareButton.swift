import CubbiCore
import SwiftUI
import UIKit

/// Opening WhatsApp hands off a draft; the user decides whether to send it.
/// If unavailable, use the native share sheet just like the Expo client.
struct WhatsAppShareButton: View {
    let message: String
    @Environment(\.openURL) private var openURL
    @State private var fallback = false

    var body: some View {
        Button {
            guard let url = WhatsAppShareURL.make(message: message) else { return }
            openURL(url) { accepted in
                if !accepted {
                    Task { @MainActor in fallback = true }
                }
            }
        } label: {
            Label("WhatsApp", systemImage: "message")
        }
        .disabled(message.isEmpty)
        .sheet(isPresented: $fallback) {
            NativeTextShareSheet(message: message)
        }
    }
}

private struct NativeTextShareSheet: UIViewControllerRepresentable {
    let message: String

    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: [message], applicationActivities: nil)
    }

    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
