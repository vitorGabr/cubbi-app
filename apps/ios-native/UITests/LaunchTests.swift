import XCTest

final class LaunchTests: XCTestCase {
    @MainActor
    func testColdLaunchShowsAppWithoutCrash() {
        let app = XCUIApplication()
        app.launchEnvironment["CUBBI_API_URL"] = "https://127.0.0.1:9"
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        let next = app.buttons["auth.welcome.next"]
        let email = app.textFields["auth.email"]
        if next.waitForExistence(timeout: 10) {
            for _ in 0..<4 {
                XCTAssertTrue(next.waitForExistence(timeout: 4))
                next.tap()
            }
        }
        XCTAssertTrue(email.waitForExistence(timeout: 10))
        XCTAssertFalse(app.buttons["auth.email.send"].isEnabled)
    }
}
