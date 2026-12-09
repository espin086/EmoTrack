import XCTest
@testable import EmoTrackMac

final class HistoryTests: XCTestCase {
    func testTwentyEightDaysInOrder() {
        let points = SampleHistory.calmShare()
        XCTAssertEqual(points.count, 28)
        XCTAssertEqual(points.map(\.day), points.map(\.day).sorted())
    }

    func testSharesStayInRange() {
        for p in SampleHistory.calmShare() {
            XCTAssertGreaterThanOrEqual(p.share, 0)
            XCTAssertLessThanOrEqual(p.share, 1)
        }
    }

    func testStatsOrdering() throws {
        let stats = try XCTUnwrap(ShareStats(SampleHistory.calmShare()))
        XCTAssertLessThanOrEqual(stats.low, stats.mean)
        XCTAssertLessThanOrEqual(stats.mean, stats.high)
    }

    func testEmptyHistoryHasNoStats() {
        XCTAssertNil(ShareStats([]))
    }

    func testPercentFormat() {
        XCTAssertEqual(percent(0.3691), "36.91%")
    }
}
