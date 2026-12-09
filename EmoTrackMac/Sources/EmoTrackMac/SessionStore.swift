import Foundation
import Observation

/// Holds one capture session. Sample mode generates observations on a timer,
/// matching the web app's sample workspace: no camera, no network.
@MainActor
@Observable
final class SessionStore {
    private(set) var observations: [Observation] = []
    private(set) var isRunning = false
    private(set) var elapsed: TimeInterval = 0

    private var task: Task<Void, Never>?
    private var startedAt: Date?

    var observed: Int { observations.count }
    var current: Emotion? { observations.last?.emotion }

    func share(of emotion: Emotion) -> Double {
        guard !observations.isEmpty else { return 0 }
        let n = observations.filter { $0.emotion == emotion }.count
        return Double(n) / Double(observations.count)
    }

    func start() {
        guard !isRunning else { return }
        isRunning = true
        startedAt = Date()
        task = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1))
                guard let self, !Task.isCancelled else { return }
                self.tick()
            }
        }
    }

    func stop() {
        isRunning = false
        task?.cancel()
        task = nil
    }

    func reset() {
        stop()
        observations = []
        elapsed = 0
    }

    private func tick() {
        if let startedAt { elapsed = Date().timeIntervalSince(startedAt) }
        // Weighted so CALM dominates, like the sample data in the web app.
        let weights: [(Emotion, Int)] = [
            (.calm, 6), (.happy, 2), (.surprised, 1), (.sad, 1),
            (.confused, 1), (.angry, 1), (.fear, 1), (.disgusted, 1),
        ]
        let total = weights.reduce(0) { $0 + $1.1 }
        var roll = Int.random(in: 0..<total)
        var pick = Emotion.calm
        for (emotion, weight) in weights {
            if roll < weight { pick = emotion; break }
            roll -= weight
        }
        observations.append(
            Observation(id: UUID(), timestamp: Date(), emotion: pick, confidence: nil)
        )
    }
}
