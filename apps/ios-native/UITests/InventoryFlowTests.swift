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

        let add = identified("inventory.addItem", in: app)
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
    func testCreateEnvironmentEditMoveAndDeleteFixtureItem() throws {
        let app = fixtureApplication(appearance: "light", scenario: "inventory-crud")
        defer { app.terminate() }
        try signIn(app)

        let allEnvironments = app.buttons["Ver todos"].firstMatch
        try waitFor(allEnvironments, timeout: 15)
        allEnvironments.tap()
        let collection = app.navigationBars["Meus ambientes"]
        try waitFor(collection, timeout: 12)
        let newEnvironment = app.buttons["Novo ambiente"]
        try waitFor(newEnvironment, timeout: 12)
        newEnvironment.tap()
        let environmentForm = app.navigationBars["Novo ambiente"]
        try waitFor(environmentForm, timeout: 12)
        let environmentTitle = app.textFields["inventory.editor.title"]
        try waitFor(environmentTitle, timeout: 12)
        environmentTitle.tap()
        environmentTitle.typeText("Garagem QA")
        XCTAssertEqual(environmentTitle.value as? String, "Garagem QA")
        let saveEnvironment = environmentForm.buttons["Salvar"]
        try waitUntilEnabled(saveEnvironment, timeout: 10)
        saveEnvironment.tap()
        try waitFor(app.navigationBars["Garagem QA"], timeout: 20)
        try waitFor(app.staticTexts["Garagem QA"], timeout: 10)
        try waitFor(app.staticTexts["Nenhum item"], timeout: 10)

        try returnToInventoryHome(app)
        try waitFor(identified("inventory.root.ui-fixture-created-3", in: app), timeout: 15)
        let originalRoom = identified("inventory.root.ui-fixture-room", in: app)
        try waitFor(originalRoom, timeout: 10)
        originalRoom.tap()
        let originalItem = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Controle QA")).firstMatch
        try waitFor(originalItem, timeout: 12)
        originalItem.tap()
        try waitFor(app.navigationBars["Controle QA"], timeout: 15)
        try waitFor(app.staticTexts["Na caixa de teste"], timeout: 12)

        let edit = app.buttons["Editar"]
        try waitFor(edit, timeout: 12)
        edit.tap()
        let itemForm = app.navigationBars["Editar item"]
        try waitFor(itemForm, timeout: 12)
        let itemTitle = app.textFields["inventory.editor.title"]
        try waitFor(itemTitle, timeout: 12)
        XCTAssertEqual(itemTitle.value as? String, "Controle QA")
        itemTitle.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)).tap()
        itemTitle.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: "Controle QA".count))
        itemTitle.typeText("Controle QA revisado")
        XCTAssertEqual(itemTitle.value as? String, "Controle QA revisado")
        let saveItem = itemForm.buttons["Salvar"]
        try waitUntilEnabled(saveItem, timeout: 10)
        saveItem.tap()
        try waitFor(app.navigationBars["Controle QA revisado"], timeout: 20)
        try waitFor(app.staticTexts["Na caixa de teste"], timeout: 12)

        let move = app.buttons["Mover"]
        try waitFor(move, timeout: 10)
        move.tap()
        let destination = identified("inventory.location.ui-fixture-created-3", in: app)
        try waitFor(destination, timeout: 15)
        destination.tap()
        let confirmLocation = identified("locations.confirm", in: app)
        try waitUntilEnabled(confirmLocation, timeout: 12)
        confirmLocation.tap()
        try waitFor(app.navigationBars["Controle QA revisado"], timeout: 20)
        let movedBreadcrumb = app.buttons.matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", "Guardado em", "Garagem QA")).firstMatch
        try waitFor(movedBreadcrumb, timeout: 15)
        let originalBreadcrumb = app.buttons.matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", "Guardado em", "Sala QA")).firstMatch
        XCTAssertFalse(originalBreadcrumb.exists && originalBreadcrumb.isHittable)
        movedBreadcrumb.tap()
        try waitFor(app.navigationBars["Garagem QA"], timeout: 15)
        let movedItem = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Controle QA revisado")).firstMatch
        try waitFor(movedItem, timeout: 15)

        let backToItem = app.navigationBars["Garagem QA"].buttons.firstMatch
        try waitFor(backToItem, timeout: 10)
        backToItem.tap()
        try waitFor(app.navigationBars["Controle QA revisado"], timeout: 15)
        let actions = app.buttons["Ações"]
        try waitFor(actions, timeout: 10)
        actions.tap()
        let delete = app.buttons["Excluir"]
        try waitFor(delete, timeout: 10)
        delete.tap()
        let confirmation = app.sheets["Excluir?"]
        try waitFor(confirmation, timeout: 10)
        let confirmDelete = confirmation.buttons["Excluir"]
        try waitFor(confirmDelete, timeout: 10)
        confirmDelete.tap()
        let noLongerVisible = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "exists == false"),
            object: app.navigationBars["Controle QA revisado"]
        )
        XCTAssertEqual(XCTWaiter.wait(for: [noLongerVisible], timeout: 15), .completed)

        try returnToInventoryHome(app)
        try search(app, term: "Controle QA revisado")
        try waitFor(app.staticTexts["Nenhum resultado"], timeout: 15)
        XCTAssertFalse(identified("inventory.result.ui-fixture-item", in: app).exists)
    }

    @MainActor
    private func returnToInventoryHome(_ app: XCUIApplication) throws {
        let homeSearch = identified("inventory.search", in: app)
        for _ in 0..<5 {
            if homeSearch.exists && homeSearch.isHittable { return }
            let back = app.navigationBars.firstMatch.buttons.firstMatch
            try waitFor(back, timeout: 8)
            back.tap()
        }
        try waitFor(homeSearch, timeout: 15)
        XCTAssertTrue(homeSearch.isHittable)
    }

    @MainActor
    func testSignOutAndSecondAccountNeverShowFirstInventory() throws {
        let app = fixtureApplication(appearance: "light", scenario: "inventory-account-switch")
        defer { app.terminate() }
        try signIn(app)
        let settings = identified("inventory.settings", in: app)
        try waitFor(settings, timeout: 10)
        settings.tap()
        let profile = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Conta de Teste")).firstMatch
        let profileText = app.staticTexts["Conta de Teste"]
        if profile.waitForExistence(timeout: 8) { profile.tap() }
        else { try waitFor(profileText, timeout: 5); profileText.tap() }

        let signOut = app.buttons["Sair da conta"]
        for _ in 0..<3 where !signOut.isHittable { app.swipeUp() }
        try waitFor(signOut, timeout: 8)
        XCTAssertTrue(signOut.isHittable)
        signOut.tap()
        let confirm = app.buttons["Sair"]
        try waitFor(confirm, timeout: 8)
        confirm.tap()

        try waitFor(app.textFields["auth.email"], timeout: 15)
        XCTAssertFalse(identified("inventory.root.ui-fixture-room", in: app).exists)
        XCTAssertFalse(app.staticTexts["Sala QA"].exists)
        try signIn(app, address: "inventory-second@cubbi.invalid", rootID: "ui-fixture-room-second")
        XCTAssertFalse(identified("inventory.root.ui-fixture-room", in: app).exists)
        XCTAssertFalse(app.staticTexts["Controle QA"].exists)
        try search(app, term: "Controle QA")
        try waitFor(app.staticTexts["Nenhum resultado"], timeout: 12)
        XCTAssertFalse(identified("inventory.result.ui-fixture-item", in: app).exists)
    }

    @MainActor
    func testRevokedOpenItemLosesContentAndActions() throws {
        let app = fixtureApplication(appearance: "light", scenario: "inventory-revoke-node")
        defer { app.terminate() }
        try signIn(app)
        let room = identified("inventory.root.ui-fixture-room", in: app)
        try waitFor(room, timeout: 10)
        room.tap()

        let item = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Controle QA")).firstMatch
        try waitFor(item, timeout: 12)
        item.tap()
        let note = app.staticTexts["Na caixa de teste"]
        try waitFor(note, timeout: 12)
        try waitFor(app.buttons["Ações"], timeout: 5)

        // Explicit refresh is a genuine, accessible detail action. Pull-to-refresh
        // remains available, but a coordinate drag must not silently skip the test.
        let denied = app.staticTexts["Este item não está mais disponível."]
        let actions = app.buttons["Ações"]
        for _ in 0..<3 {
            if denied.exists { break }
            guard actions.exists else { break }
            actions.tap()
            let stable = identified("inventory.detail.refresh", in: app)
            let refresh = stable.waitForExistence(timeout: 3) ? stable : app.buttons["Atualizar"]
            try waitFor(refresh, timeout: 8)
            refresh.tap()
            if denied.waitForExistence(timeout: 4) { break }
        }
        try waitFor(denied, timeout: 12)
        XCTAssertFalse(note.exists)
        XCTAssertFalse(app.navigationBars["Controle QA"].exists)
        XCTAssertFalse(app.buttons["Ações"].exists)
        XCTAssertFalse(app.buttons["Editar"].exists)
        XCTAssertFalse(app.buttons["Mover"].exists)
        XCTAssertFalse(app.buttons["Gerenciar fotos"].exists)
    }

    @MainActor
    private func fixtureApplication(appearance: String, scenario: String = "inventory-smoke") -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment["CUBBI_API_URL"] = "https://127.0.0.1:9"
        app.launchEnvironment["CUBBI_UI_TEST_SCENARIO"] = scenario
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
    private func signIn(_ app: XCUIApplication, address: String = "inventory-test@cubbi.invalid", rootID: String = "ui-fixture-room") throws {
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
        email.typeText(address)
        try waitFor(send, timeout: 8)
        XCTAssertTrue(send.isEnabled)
        send.tap()

        let otp = app.textFields["auth.otp"]
        try waitFor(otp, timeout: 15)
        otp.tap()
        otp.typeText("123456")

        try waitFor(app.buttons["inventory.root." + rootID], timeout: 45)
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
            let app = XCUIApplication()
            print("CUBBI_UI_DIAGNOSTIC: " + app.debugDescription)
            if app.state == .runningForeground {
                let screenshot = XCTAttachment(screenshot: app.screenshot())
                screenshot.name = "cubbi-preview-ui-error"
                screenshot.lifetime = .keepAlways
                add(screenshot)
            }
            XCTFail("Expected UI element: \(element)", file: file, line: line)
            throw InventoryFlowFailure.missingElement
        }
    }

    private enum InventoryFlowFailure: Error {
        case missingElement
    }
}
