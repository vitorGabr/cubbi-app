import Foundation
import XCTest
@testable import CubbiCore

final class WhatsAppShareURLTests: XCTestCase {
    func testUserTextRemainsOneParameter() throws {
        let text = "Olá + &phone=123? 🎉\nhttps://cubbi.site/a?b=c#d"
        let url = try XCTUnwrap(WhatsAppShareURL.make(message: text))
        let components = try XCTUnwrap(URLComponents(url: url, resolvingAgainstBaseURL: false))
        XCTAssertEqual(components.scheme, "whatsapp")
        XCTAssertEqual(components.host, "send")
        XCTAssertEqual(components.queryItems, [URLQueryItem(name: "text", value: text)])
        XCTAssertTrue(url.absoluteString.contains("%2B"))
    }

    func testEmptyMessageDoesNotOpenApp() {
        XCTAssertNil(WhatsAppShareURL.make(message: ""))
    }
}
