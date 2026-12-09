# EmoTrackMac

A native macOS (SwiftUI) client for EmoTrack. It follows the dark tokens in
[ui-ux-designs-](https://github.com/espin086/ui-ux-designs-) (`design-system/tokens.css`).

## Status

- Analytics view with a 28-day Calm share chart (sample data) and a picture-in-picture camera.
- Live camera preview with Apple Vision face detection (draws a face box; it does not label emotions).
- Live capture tab with a sample-mode session simulator (no camera, no network).
- Emotion labels are not detected yet. `ExpressionDetector` in `CameraModel.swift` is the seam for a Core ML classifier.
- Not yet compiled in CI. First build and run on a Mac is still to do.

## Run

Requires macOS 14 and Xcode 15.3 or later (Swift 5.10).

```bash
cd EmoTrackMac
swift run
```

Or open `Package.swift` in Xcode. The first camera start asks for permission. `swift run` embeds
`Resources/Info.plist` so macOS shows the prompt.

## Test

```bash
swift test
```
