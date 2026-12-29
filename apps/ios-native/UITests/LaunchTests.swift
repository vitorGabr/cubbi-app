import XCTest

final class LaunchTests: XCTestCase {
    @MainActor
    func testColdLaunchShowsAppWithoutCrash() {
        let app = XCUIApplication()
        app.launchEnvironment["CUBBI_API_URL"] = "https://127.0.0.1:9"
        app.launchEnvironment["CUBBI_UI_TEST_SCENARIO"] = "inventory-smoke"
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        let next = app.buttons["auth.welcome.next"]
        let email = app.textFields["auth.email"]
        if !email.exists && next.waitForExistence(timeout: 20) {
            for _ in 0..<4 {
                XCTAssertTrue(next.waitForExistence(timeout: 4))
                next.tap()
            }
        }
        guard email.waitForExistence(timeout: 20) else {
            print("CUBBI_UI_DIAGNOSTIC: " + app.debugDescription)
            let screenshot = XCTAttachment(screenshot: app.screenshot())
            screenshot.name = "cubbi-preview-auth-error"
            screenshot.lifetime = .keepAlways
            add(screenshot)
            XCTFail("Expected auth.email after welcome")
            return
        }
        XCTAssertFalse(app.buttons["auth.email.send"].isEnabled)
    }
}
