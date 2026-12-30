import XCTest

final class SharingLoansFlowTests: XCTestCase {
    @MainActor
    func testViewerSeesOnlyGrantedRoomAndRedactedPathWithoutEditActions() throws {
        let app = fixtureApplication(scenario: "sharing-viewer")
        defer { app.terminate() }
        try signIn(app)
        try openSharing(app)

        let received = app.buttons["Recebidos"]
        try waitFor(received)
        received.tap()
        try tapRow("Casa compartilhada QA", in: app)
        try tapRow("Quarto permitido QA", in: app, beforeTap: {
            XCTAssertFalse(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "Quarto sem acesso QA")).firstMatch.exists)
        })

        let roomPath = app.staticTexts["Casa compartilhada QA · Quarto permitido QA"]
        try waitFor(roomPath)
        XCTAssertTrue(app.staticTexts["Visualizador"].exists)
        XCTAssertFalse(app.buttons["Ações"].exists)
        XCTAssertFalse(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "Raiz externa QA")).firstMatch.exists)
        try tapRow("Caneca compartilhada QA", in: app)

        try waitFor(app.staticTexts["Descrição compartilhada QA"])
        try waitFor(app.staticTexts["Casa compartilhada QA · Quarto permitido QA · Caneca compartilhada QA"])
        XCTAssertTrue(app.staticTexts["Visualizador"].exists)
        XCTAssertFalse(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "Raiz externa QA")).firstMatch.exists)
        XCTAssertFalse(app.buttons["Ações"].exists)
        XCTAssertFalse(app.buttons["Editar"].exists)
        XCTAssertFalse(app.buttons["Mover"].exists)
    }

    @MainActor
    func testReturnLoanMovesItemToReturnedSectionAndUpdatesActiveCount() throws {
        let app = fixtureApplication(scenario: "loan-return")
        defer { app.terminate() }
        try signIn(app)
        try openSharing(app)
        try tapRow("Meus empréstimos", in: app)

        try waitFor(app.buttons["Emprestei · 1"])
        try waitFor(app.staticTexts["Em andamento"])
        try waitFor(app.staticTexts["Para: Vizinha QA"])
        try waitFor(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Controle QA")).firstMatch)
        let returned = app.buttons["Devolvido"]
        try waitFor(returned)
        returned.tap()
        let confirm = app.buttons["Marcar devolvido"]
        try waitFor(confirm)
        confirm.tap()

        try waitFor(app.buttons["Emprestei · 0"])
        try waitFor(app.staticTexts["Devolvidos"])
        try waitFor(app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Controle QA")).firstMatch)
        XCTAssertFalse(app.staticTexts["Em andamento"].exists)
        XCTAssertFalse(returned.exists)
    }

    @MainActor
    private func fixtureApplication(scenario: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment["CUBBI_API_URL"] = "https://127.0.0.1:9"
        app.launchEnvironment["CUBBI_UI_TEST_SCENARIO"] = scenario
        app.launchEnvironment["CUBBI_UI_TEST_APPEARANCE"] = "light"
        app.launchArguments += ["-AppleLanguages", "(pt-BR)", "-AppleLocale", "pt_BR"]
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        return app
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
        try waitFor(email, timeout: 20)
        email.tap()
        email.typeText("inventory-test@cubbi.invalid")
        let send = app.buttons["auth.email.send"]
        try waitFor(send, timeout: 8)
        send.tap()
        let otp = app.textFields["auth.otp"]
        try waitFor(otp)
        otp.tap()
        otp.typeText("123456")
        try waitFor(app.descendants(matching: .any).matching(identifier: "inventory.root.ui-fixture-room").firstMatch, timeout: 25)
    }

    @MainActor
    private func openSharing(_ app: XCUIApplication) throws {
        let tab = app.tabBars.buttons["Compartilhar"]
        try waitFor(tab)
        tab.tap()
    }

    @MainActor
    private func tapRow(_ title: String, in app: XCUIApplication, beforeTap: (() -> Void)? = nil) throws {
        let button = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", title)).firstMatch
        let staticText = app.staticTexts[title].firstMatch
        if !button.waitForExistence(timeout: 8) {
            try waitFor(staticText, timeout: 8)
        }
        let row = button.exists ? button : staticText
        for _ in 0..<4 where !row.isHittable { app.swipeUp() }
        XCTAssertTrue(row.isHittable, "Expected tappable row: \(title)")
        beforeTap?()
        row.tap()
    }

    @MainActor
    private func waitFor(_ element: XCUIElement, timeout: TimeInterval = 15,
                         file: StaticString = #filePath, line: UInt = #line) throws {
        guard element.waitForExistence(timeout: timeout) else {
            let app = XCUIApplication()
            print("CUBBI_UI_DIAGNOSTIC: " + app.debugDescription)
            if app.state == .runningForeground {
                let screenshot = XCTAttachment(screenshot: app.screenshot())
                screenshot.name = "cubbi-sharing-loans-ui-error"
                screenshot.lifetime = .keepAlways
                add(screenshot)
            }
            XCTFail("Expected UI element: \(element)", file: file, line: line)
            throw FlowFailure.missingElement
        }
    }

    private enum FlowFailure: Error { case missingElement }
}
