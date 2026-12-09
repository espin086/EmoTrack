import Foundation

struct DayShare: Identifiable {
    let day: Date
    let share: Double
    var id: Date { day }
}

/// 28 days of sample CALM share, deterministic so the chart doesn't jump on relaunch.
/// Replaced by a SwiftData query once real sessions are stored.
enum SampleHistory {
    static func calmShare(days: Int = 28, endingAt end: Date = .now) -> [DayShare] {
        let cal = Calendar.current
        let today = cal.startOfDay(for: end)
        return (0..<days).map { i in
            let day = cal.date(byAdding: .day, value: i - (days - 1), to: today)!
            let raw = 0.37 + 0.18 * sin(Double(i) * 0.7) + 0.07 * cos(Double(i) * 1.9)
            return DayShare(day: day, share: min(max(raw, 0), 1))
        }
    }
}

struct ShareStats {
    let latest: Double
    let high: Double
    let low: Double
    let mean: Double

    init?(_ points: [DayShare]) {
        guard let last = points.last else { return nil }
        let values = points.map(\.share)
        latest = last.share
        high = values.max() ?? 0
        low = values.min() ?? 0
        mean = values.reduce(0, +) / Double(values.count)
    }
}

func percent(_ value: Double, digits: Int = 2) -> String {
    String(format: "%.\(digits)f%%", value * 100)
}
