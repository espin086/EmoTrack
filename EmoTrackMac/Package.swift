// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "EmoTrackMac",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(
            name: "EmoTrackMac",
            linkerSettings: [
                // Embeds Info.plist so macOS shows the camera permission prompt
                // when you run with `swift run`. Xcode projects use their own plist.
                .unsafeFlags([
                    "-Xlinker", "-sectcreate",
                    "-Xlinker", "__TEXT",
                    "-Xlinker", "__info_plist",
                    "-Xlinker", "Resources/Info.plist",
                ])
            ]
        ),
        .testTarget(name: "EmoTrackMacTests", dependencies: ["EmoTrackMac"]),
    ]
)
