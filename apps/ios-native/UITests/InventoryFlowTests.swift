import UIKit
import XCTest

final class InventoryFlowTests: XCTestCase {
    @MainActor
    func testOTPAuthenticatesAndFindsFixtureItem() throws {
        let app = fixtureApplication(appearance: "light")
        defer { app.terminate() }

        try signIn(app)
        attachPreview(app, appearance: "light")
        try search(app, term: "Controle QA")
        let result = identified("inventory.result.ui-fixture-item", in: app)
        try waitFor(result, timeout: 15)
        XCTAssertTrue(result.label.contains("Controle QA") || result.staticTexts["Controle QA"].exists)
    }

    @MainActor
    func testCreateItemThroughWizardThenFindItBySearch() throws {
        let app = fixtureApplication(appearance: "dark")
        defer { app.terminate() }
        try signIn(app)
        attachPreview(app, appearance: "dark")

        let add = app.buttons["inventory.addItem"]
        try waitFor(add, timeout: 15)
        add.tap()

        let next = app.buttons["Próximo"]
        try waitFor(next, timeout: 15)
        next.tap()

        let title = app.textFields["inventory.editor.title"]
        try waitFor(title, timeout: 15)
        title.tap()
        title.typeText("Chave QA criada")
        try waitFor(next, timeout: 8)
        XCTAssertTrue(next.isEnabled)
        next.tap()

        let location = app.buttons["inventory.editor.location"]
        try waitFor(location, timeout: 12)
        location.tap()

        let room = identified("inventory.location.ui-fixture-room", in: app)
        try waitFor(room, timeout: 15)
        room.tap()

        let selectRoom = identified("locations.confirm", in: app)
        try waitUntilEnabled(selectRoom, timeout: 15)
        selectRoom.tap()

        try waitFor(next, timeout: 12)
        XCTAssertTrue(next.isEnabled)
        next.tap()

        let skip = app.buttons["Pular"]
        try waitFor(skip, timeout: 12)
        skip.tap()

        try waitFor(app.staticTexts["Item guardado!"], timeout: 20)
        XCTAssertTrue(app.staticTexts["Chave QA criada"].waitForExistence(timeout: 8))
        let done = app.buttons["Concluir"]
        try waitFor(done, timeout: 20)
        done.tap()

        try search(app, term: "Chave QA criada")
        let createdResult = identified("inventory.result.ui-fixture-created-3", in: app)
        try waitFor(createdResult, timeout: 15)
        XCTAssertTrue(createdResult.label.contains("Chave QA criada") || createdResult.staticTexts["Chave QA criada"].exists)
    }

    @MainActor
    private func fixtureApplication(appearance: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment["CUBBI_API_URL"] = "https://127.0.0.1:9"
        app.launchEnvironment["CUBBI_UI_TEST_SCENARIO"] = "inventory-smoke"
        app.launchEnvironment["CUBBI_UI_TEST_APPEARANCE"] = appearance
        app.launchArguments += ["-AppleLanguages", "(pt-BR)", "-AppleLocale", "pt_BR"]
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        return app
    }

    @MainActor
    private func attachPreview(_ app: XCUIApplication, appearance: String) {
        let screenshot = app.screenshot()
        let attachment = XCTAttachment(screenshot: screenshot)
        attachment.name = "cubbi-preview-home-" + appearance
        attachment.lifetime = .keepAlways
        add(attachment)

        guard let cgImage = UIImage(data: screenshot.pngRepresentation)?.cgImage else {
            return XCTFail("Unable to inspect fixture screenshot")
        }

        let width = 32
        let height = 32
        var bytes = [UInt8](repeating: 0, count: width * height * 4)
        let sampled = bytes.withUnsafeMutableBytes { buffer -> Bool in
            guard let context = CGContext(
                data: buffer.baseAddress, width: width, height: height,
                bitsPerComponent: 8, bytesPerRow: width * 4,
                space: CGColorSpaceCreateDeviceRGB(),
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
            ) else { return false }
            context.draw(cgImage, in: CGRect(x: 0, y: 0, width: CGFloat(width), height: CGFloat(height)))
            return true
        }
        guard sampled else { return XCTFail("Unable to sample fixture screenshot") }

        var luminances: [Int] = []
        for row in 4..<28 {
            for column in 1..<31 {
                let pixel = (row * width + column) * 4
                let luminance = (Int(bytes[pixel]) * 3 + Int(bytes[pixel + 1]) * 6 + Int(bytes[pixel + 2])) / 10
                luminances.append(luminance)
            }
        }
        luminances.sort()
        let median = luminances[luminances.count / 2]
        if appearance == "dark" {
            XCTAssertLessThan(median, 110, "Fixture dark screenshot must actually be dark")
        } else {
            XCTAssertGreaterThan(median, 145, "Fixture light screenshot must actually be light")
        }
    }

    @MainActor
    private func signIn(_ app: XCUIApplication) throws {
        let email = app.textFields["auth.email"]
        let next = app.buttons["auth.welcome.next"]
        if !email.exists && next.waitForExistence(timeout: 20) {
            for _ in 0..<4 {
                try waitFor(next, timeout: 5)
                next.tap()
            }
        }

        if !email.waitForExistence(timeout: 20) {
            print("CUBBI_UI_DIAGNOSTIC: " + app.debugDescription)
            let screenshot = XCTAttachment(screenshot: app.screenshot())
            screenshot.name = "cubbi-preview-auth-error"
            screenshot.lifetime = .keepAlways
            add(screenshot)
            XCTFail("Expected auth.email after welcome")
            throw InventoryFlowFailure.missingElement
        }
        let send = app.buttons["auth.email.send"]
        XCTAssertFalse(send.isEnabled)
        email.tap()
        email.typeText("inventory-test@cubbi.invalid")
        try waitFor(send, timeout: 8)
        XCTAssertTrue(send.isEnabled)
        send.tap()

        let otp = app.textFields["auth.otp"]
        try waitFor(otp, timeout: 15)
        otp.tap()
        otp.typeText("123456")

        try waitFor(identified("inventory.root.ui-fixture-room", in: app), timeout: 25)
        XCTAssertTrue(app.buttons["inventory.search"].waitForExistence(timeout: 10))
    }

    @MainActor
    private func search(_ app: XCUIApplication, term: String) throws {
        let searchLink = app.buttons["inventory.search"]
        try waitFor(searchLink, timeout: 15)
        searchLink.tap()
        let searchField = app.searchFields.firstMatch
        try waitFor(searchField, timeout: 15)
        searchField.tap()
        searchField.typeText(term)
    }

    @MainActor
    private func identified(_ identifier: String, in app: XCUIApplication) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: identifier).firstMatch
    }

    @MainActor
    private func waitUntilEnabled(_ element: XCUIElement, timeout: TimeInterval) throws {
        let predicate = NSPredicate(format: "exists == true AND enabled == true")
        let ready = XCTNSPredicateExpectation(predicate: predicate, object: element)
        guard XCTWaiter.wait(for: [ready], timeout: timeout) == .completed else {
            XCTFail("Expected enabled UI element: \(element)")
            throw InventoryFlowFailure.missingElement
        }
    }

    @MainActor
    private func waitFor(
        _ element: XCUIElement,
        timeout: TimeInterval,
        file: StaticString = #filePath,
        line: UInt = #line
    ) throws {
        guard element.waitForExistence(timeout: timeout) else {
            XCTFail("Expected UI element: \(element)", file: file, line: line)
            throw InventoryFlowFailure.missingElement
        }
    }

    private enum InventoryFlowFailure: Error {
        case missingElement
    }
}
