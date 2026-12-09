import SwiftUI

enum Section: String, CaseIterable, Identifiable {
    case live = "Live capture"
    case analytics = "Analytics"
    case log = "Observation log"
    case settings = "Settings"

    var id: String { rawValue }

    var symbol: String {
        switch self {
        case .live: "square.grid.2x2"
        case .analytics: "chart.bar"
        case .log: "clock"
        case .settings: "gearshape"
        }
    }
}

struct ContentView: View {
    @State private var store = SessionStore()
    @State private var camera = CameraModel()
    @State private var selection: Section = .analytics

    var body: some View {
        HStack(spacing: 0) {
            Sidebar(selection: $selection)
            Divider().overlay(Tokens.border)
            Group {
                switch selection {
                case .live: LiveCaptureView(store: store)
                case .analytics: AnalyticsView(store: store, camera: camera)
                default: PlaceholderView(title: selection.rawValue)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(Tokens.bg)
        .foregroundStyle(Tokens.text)
        .frame(minWidth: 760, minHeight: 520)
    }
}

struct Sidebar: View {
    @Binding var selection: Section

    var body: some View {
        VStack(spacing: Tokens.space2) {
            ForEach(Section.allCases) { section in
                Button {
                    selection = section
                } label: {
                    Image(systemName: section.symbol)
                        .font(.system(size: 17))
                        .frame(width: 36, height: 36)
                        .foregroundStyle(selection == section ? Tokens.accent : Tokens.textMuted)
                        .background(
                            RoundedRectangle(cornerRadius: Tokens.radius)
                                .fill(selection == section ? Tokens.border : .clear)
                        )
                }
                .buttonStyle(.plain)
                .help(section.rawValue)
                .accessibilityLabel(section.rawValue)
            }
            Spacer()
        }
        .padding(.vertical, Tokens.space3)
        .frame(width: 56)
        .background(Tokens.surface)
    }
}

struct PlaceholderView: View {
    let title: String

    var body: some View {
        VStack(spacing: Tokens.space2) {
            Text(title).font(.title2.weight(.medium))
            Text("Coming next.").foregroundStyle(Tokens.textMuted)
        }
    }
}

struct LiveCaptureView: View {
    let store: SessionStore

    var body: some View {
        VStack(alignment: .leading, spacing: Tokens.space4) {
            header
            HStack(alignment: .top, spacing: Tokens.space4) {
                VStack(alignment: .leading, spacing: Tokens.space4) {
                    cameraPane
                    counters
                }
                .frame(maxWidth: .infinity)
                VStack(alignment: .leading, spacing: Tokens.space4) {
                    readout
                    distribution
                }
                .frame(maxWidth: .infinity)
            }
            Spacer(minLength: 0)
            controls
        }
        .padding(Tokens.space6)
    }

    private var header: some View {
        HStack {
            Text("Live capture").font(.title2.weight(.medium))
            Spacer()
            Label(store.isRunning ? "SAMPLE RUNNING" : "STOPPED", systemImage: "circle.fill")
                .font(.system(.caption, design: .monospaced))
                .foregroundStyle(store.isRunning ? Tokens.success : Tokens.textMuted)
        }
    }

    private var cameraPane: some View {
        RoundedRectangle(cornerRadius: Tokens.radius)
            .fill(Tokens.surface)
            .overlay(RoundedRectangle(cornerRadius: Tokens.radius).stroke(Tokens.border))
            .overlay {
                VStack(spacing: Tokens.space2) {
                    Image(systemName: "camera").font(.system(size: 24))
                    Text("Sample simulation").font(.callout)
                    Text("Camera preview arrives with on-device detection.")
                        .font(.caption)
                        .foregroundStyle(Tokens.textMuted)
                }
                .foregroundStyle(Tokens.textMuted)
            }
            .frame(height: 200)
    }

    private var counters: some View {
        HStack(spacing: Tokens.space3) {
            StatTile(label: "ELAPSED", value: Self.clock(store.elapsed))
            StatTile(label: "OBSERVED", value: "\(store.observed)")
        }
    }

    private var readout: some View {
        VStack(alignment: .leading, spacing: Tokens.space1) {
            Text("CURRENT EXPRESSION").font(.system(.caption, design: .monospaced)).foregroundStyle(Tokens.textMuted)
            Text(store.current?.rawValue ?? "—")
                .font(.system(size: 44, weight: .medium, design: .monospaced))
                .foregroundStyle(store.current?.color ?? Tokens.textMuted)
            Text("Confidence appears once a model runs.")
                .font(.caption)
                .foregroundStyle(Tokens.textMuted)
        }
    }

    private var distribution: some View {
        VStack(alignment: .leading, spacing: Tokens.space2) {
            Text("SESSION DISTRIBUTION").font(.system(.caption, design: .monospaced)).foregroundStyle(Tokens.textMuted)
            ForEach(Emotion.allCases) { emotion in
                let share = store.share(of: emotion)
                HStack(spacing: Tokens.space2) {
                    Text(emotion.rawValue)
                        .font(.system(.caption, design: .monospaced))
                        .foregroundStyle(Tokens.textMuted)
                        .frame(width: 84, alignment: .leading)
                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Capsule().fill(Tokens.border)
                            Capsule().fill(emotion.color).frame(width: geo.size.width * share)
                        }
                    }
                    .frame(height: 6)
                    Text("\(Int((share * 100).rounded()))%")
                        .font(.system(.caption, design: .monospaced))
                        .frame(width: 40, alignment: .trailing)
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    private var controls: some View {
        HStack {
            Button(store.isRunning ? "Stop simulation" : "Start simulation") {
                store.isRunning ? store.stop() : store.start()
            }
            .keyboardShortcut(.return, modifiers: .command)
            Button("Reset") { store.reset() }
            Spacer()
        }
    }

    static func clock(_ seconds: TimeInterval) -> String {
        let s = Int(seconds)
        return String(format: "%02d:%02d", s / 60, s % 60)
    }
}

struct StatTile: View {
    let label: String
    let value: String

    var body: some View {
        VStack(alignment: .leading, spacing: Tokens.space1) {
            Text(label).font(.system(.caption, design: .monospaced)).foregroundStyle(Tokens.textMuted)
            Text(value).font(.system(size: 22, weight: .medium, design: .monospaced))
        }
        .padding(Tokens.space3)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: Tokens.radius).fill(Tokens.surface))
        .overlay(RoundedRectangle(cornerRadius: Tokens.radius).stroke(Tokens.border))
    }
}
