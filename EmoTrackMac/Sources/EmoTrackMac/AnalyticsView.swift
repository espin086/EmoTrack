import Charts
import SwiftUI

/// Variation A3: analytics first, with a small picture-in-picture camera.
struct AnalyticsView: View {
    let store: SessionStore
    let camera: CameraModel

    private let history = SampleHistory.calmShare()

    var body: some View {
        let stats = ShareStats(history)
        VStack(alignment: .leading, spacing: Tokens.space4) {
            header(stats)
            ZStack(alignment: .topTrailing) {
                chart
                PictureInPicture(camera: camera)
                    .padding(Tokens.space3)
            }
            HStack(spacing: Tokens.space3) {
                StatTile(label: "OBSERVED", value: "1,490")
                StatTile(label: "MEAN", value: stats.map { percent($0.mean) } ?? "—")
                StatTile(label: "HIGH", value: stats.map { percent($0.high) } ?? "—")
                StatTile(label: "LOW", value: stats.map { percent($0.low) } ?? "—")
            }
        }
        .padding(Tokens.space6)
    }

    private func header(_ stats: ShareStats?) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(stats.map { percent($0.latest) } ?? "—")
                .font(.system(size: 34, weight: .medium, design: .monospaced))
            Text("CALM · 28D")
                .font(.system(.caption, design: .monospaced))
                .foregroundStyle(Tokens.textMuted)
            Spacer()
            Text("Sample data")
                .font(.system(.caption, design: .monospaced))
                .foregroundStyle(Tokens.textMuted)
        }
    }

    private var chart: some View {
        Chart(history) { point in
            AreaMark(x: .value("Day", point.day), y: .value("Share", point.share))
                .foregroundStyle(Tokens.success.opacity(0.12))
            LineMark(x: .value("Day", point.day), y: .value("Share", point.share))
                .foregroundStyle(Tokens.success)
                .lineStyle(StrokeStyle(lineWidth: 2))
        }
        .chartYScale(domain: 0...1)
        .chartYAxis {
            AxisMarks(values: [0, 0.25, 0.5, 0.75, 1]) { value in
                AxisGridLine().foregroundStyle(Tokens.border)
                AxisValueLabel {
                    if let v = value.as(Double.self) {
                        Text("\(Int(v * 100))%").foregroundStyle(Tokens.textMuted)
                    }
                }
            }
        }
        .chartXAxis {
            AxisMarks(values: .stride(by: .day, count: 7)) { _ in
                AxisValueLabel(format: .dateTime.month(.abbreviated).day())
                    .foregroundStyle(Tokens.textMuted)
            }
        }
        .frame(minHeight: 240)
        .accessibilityLabel("Calm share over the last 28 days")
    }
}

struct PictureInPicture: View {
    let camera: CameraModel

    private let size = CGSize(width: 200, height: 140)

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            RoundedRectangle(cornerRadius: Tokens.radius).fill(Tokens.surface)
            content
            statusChip
                .padding(Tokens.space1)
        }
        .frame(width: size.width, height: size.height)
        .clipShape(RoundedRectangle(cornerRadius: Tokens.radius))
        .overlay(
            RoundedRectangle(cornerRadius: Tokens.radius)
                .stroke(camera.status == .running ? Tokens.success : Tokens.border)
        )
    }

    @ViewBuilder
    private var content: some View {
        switch camera.status {
        case .running:
            CameraPreview(session: camera.session)
            FaceBox(rect: camera.faceRect)
        case .idle:
            VStack(spacing: Tokens.space2) {
                Image(systemName: "camera").font(.system(size: 20))
                Button("Start camera") { Task { await camera.start() } }
                    .controlSize(.small)
            }
            .foregroundStyle(Tokens.textMuted)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        case .denied:
            message("Camera access is off. Allow it in System Settings, Privacy and Security, Camera.")
        case .failed(let reason):
            message(reason)
        }
    }

    private func message(_ text: String) -> some View {
        Text(text)
            .font(.caption)
            .multilineTextAlignment(.center)
            .foregroundStyle(Tokens.danger)
            .padding(Tokens.space2)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    @ViewBuilder
    private var statusChip: some View {
        if camera.status == .running {
            HStack(spacing: Tokens.space2) {
                Text(camera.faceRect == nil ? "NO FACE" : "FACE")
                    .font(.system(.caption2, design: .monospaced))
                    .padding(.horizontal, 6).padding(.vertical, 2)
                    .background(Tokens.bg.opacity(0.85), in: RoundedRectangle(cornerRadius: 4))
                    .foregroundStyle(camera.faceRect == nil ? Tokens.textMuted : Tokens.success)
                Button("Stop") { camera.stop() }
                    .controlSize(.mini)
            }
        }
    }
}

/// Draws the Vision face box over the preview. Vision's origin is bottom-left and
/// the preview is mirrored, so flip y and mirror x.
struct FaceBox: View {
    let rect: CGRect?

    var body: some View {
        GeometryReader { geo in
            if let r = rect {
                let w = r.width * geo.size.width
                let h = r.height * geo.size.height
                let x = (1 - r.maxX) * geo.size.width
                let y = (1 - r.maxY) * geo.size.height
                RoundedRectangle(cornerRadius: 4)
                    .stroke(Tokens.success, lineWidth: 1.5)
                    .frame(width: w, height: h)
                    .position(x: x + w / 2, y: y + h / 2)
            }
        }
    }
}
