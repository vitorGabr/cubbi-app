import XCTest

final class InventoryExtrasFlowTests: XCTestCase {
    @MainActor
    func testTypedQuantityCreateEditReloadAndRemove() throws {
        let app = XCUIApplication()
        app.launchEnvironment["CUBBI_API_URL"] = "https://127.0.0.1:9"
        app.launchEnvironment["CUBBI_UI_TEST_SCENARIO"] = "inventory-typed-properties"
        app.launchEnvironment["CUBBI_UI_TEST_APPEARANCE"] = "light"
        app.launchArguments += ["-AppleLanguages", "(pt-BR)", "-AppleLocale", "pt_BR"]
        app.launch()
        defer { app.terminate() }
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))

        try signIn(app)
        try openItem(app)
        let add = app.descendants(matching: .any).matching(identifier: "properties.add").firstMatch
        try reveal(add, in: app)
        add.tap()
        let quantity = app.staticTexts["Quantidade"].firstMatch
        try awaitElement(quantity, in: app)
        quantity.tap()

        let increase = app.buttons["Aumentar"]
        try awaitElement(increase, in: app)
        increase.tap()
        increase.tap()
        let save = app.buttons["Salvar"]
        try reveal(save, in: app)
        XCTAssertTrue(save.isEnabled)
        save.tap()

        try revealQuantity("3 unidades", in: app).tap()
        try awaitElement(increase, in: app)
        increase.tap()
        try reveal(save, in: app)
        XCTAssertTrue(save.isEnabled)
        save.tap()

        _ = try revealQuantity("4 unidades", in: app)
        XCTAssertFalse(quantityExists("3 unidades", in: app))

        let actions = app.buttons["Ações"]
        try awaitElement(actions, in: app)
        actions.tap()
        let refreshID = app.descendants(matching: .any).matching(identifier: "inventory.detail.refresh").firstMatch
        let refresh = refreshID.waitForExistence(timeout: 3) ? refreshID : app.buttons["Atualizar"]
        try awaitElement(refresh, in: app)
        refresh.tap()
        _ = try revealQuantity("4 unidades", in: app)
        XCTAssertFalse(quantityExists("3 unidades", in: app))

        try revealQuantity("4 unidades", in: app).tap()
        let remove = app.buttons["Remover detalhe"]
        try reveal(remove, in: app)
        remove.tap()
        let confirm = app.buttons["Remover"]
        try awaitElement(confirm, in: app)
        confirm.tap()
        let emptyHint = app.staticTexts["Adicione quantidade, medidas, garantia e outros detalhes."]
        try reveal(emptyHint, in: app)
        XCTAssertFalse(quantityExists("4 unidades", in: app))
        XCTAssertFalse(quantityExists("3 unidades", in: app))
    }

    @MainActor
    private func quantityButton(_ value: String, in app: XCUIApplication) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", "Quantidade", value)).firstMatch
    }

    @MainActor
    private func quantityExists(_ value: String, in app: XCUIApplication) -> Bool {
        quantityButton(value, in: app).exists || app.staticTexts[value].firstMatch.exists
    }

    @MainActor
    private func revealQuantity(_ value: String, in app: XCUIApplication) throws -> XCUIElement {
        let row = quantityButton(value, in: app)
        let text = app.staticTexts[value].firstMatch
        for _ in 0..<5 {
            if row.waitForExistence(timeout: 2) && row.isHittable { return row }
            if text.exists && text.isHittable { return text }
            app.swipeUp()
        }
        if row.exists && row.isHittable { return row }
        if text.exists && text.isHittable { return text }
        throw reportFailure(row, in: app)
    }

    @MainActor
    private func signIn(_ app: XCUIApplication) throws {
        let email = app.textFields["auth.email"]
        let next = app.buttons["auth.welcome.next"]
        if !email.exists && next.waitForExistence(timeout: 20) {
            for _ in 0..<4 {
                try awaitElement(next, in: app)
                next.tap()
            }
        }
        try awaitElement(email, in: app)
        email.tap()
        email.typeText("inventory-test@cubbi.invalid")
        let send = app.buttons["auth.email.send"]
        try awaitElement(send, in: app)
        XCTAssertTrue(send.isEnabled)
        send.tap()
        let otp = app.textFields["auth.otp"]
        try awaitElement(otp, in: app)
        otp.tap()
        otp.typeText("123456")
        try awaitElement(app.descendants(matching: .any).matching(identifier: "inventory.root.ui-fixture-room").firstMatch, in: app, timeout: 25)
    }

    @MainActor
    private func openItem(_ app: XCUIApplication) throws {
        let room = app.descendants(matching: .any).matching(identifier: "inventory.root.ui-fixture-room").firstMatch
        try awaitElement(room, in: app)
        room.tap()
        let item = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Controle QA")).firstMatch
        try awaitElement(item, in: app)
        item.tap()
        try awaitElement(app.staticTexts["Na caixa de teste"], in: app)
    }

    @MainActor
    private func reveal(_ element: XCUIElement, in app: XCUIApplication) throws {
        for _ in 0..<5 {
            if element.waitForExistence(timeout: 2) && element.isHittable { return }
            app.swipeUp()
        }
        try awaitElement(element, in: app)
        guard element.isHittable else { throw reportFailure(element, in: app) }
    }

    @MainActor
    private func awaitElement(_ element: XCUIElement, in app: XCUIApplication,
                              timeout: TimeInterval = 20) throws {
        guard element.waitForExistence(timeout: timeout) else {
            throw reportFailure(element, in: app)
        }
    }

    @MainActor
    private func reportFailure(_ element: XCUIElement, in app: XCUIApplication) -> MissingElement {
        print("CUBBI_UI_DIAGNOSTIC: " + app.debugDescription)
        if app.state == .runningForeground {
            let attachment = XCTAttachment(screenshot: app.screenshot())
            attachment.name = "cubbi-preview-ui-error"
            attachment.lifetime = .keepAlways
            add(attachment)
        }
        XCTFail("Expected UI element: \(element)")
        return MissingElement()
    }

    private struct MissingElement: Error {}
}
