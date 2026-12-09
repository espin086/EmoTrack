import XCTest
@testable import EmoTrackMac

@MainActor
final class SessionStoreTests: XCTestCase {
    func testStartsEmpty() {
        let store = SessionStore()
        XCTAssertEqual(store.observed, 0)
        XCTAssertNil(store.current)
        XCTAssertEqual(store.share(of: .calm), 0)
    }

    func testResetClearsSession() {
        let store = SessionStore()
        store.reset()
        XCTAssertFalse(store.isRunning)
        XCTAssertEqual(store.elapsed, 0)
    }

    func testClockFormat() {
        XCTAssertEqual(LiveCaptureView.clock(24), "00:24")
        XCTAssertEqual(LiveCaptureView.clock(125), "02:05")
    }
}
