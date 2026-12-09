import SwiftUI

@main
struct EmoTrackMacApp: App {
    var body: some Scene {
        WindowGroup("EmoTrack") {
            ContentView()
                .preferredColorScheme(.dark)
        }
        .windowStyle(.titleBar)
    }
}
