import SwiftUI

// Mirrors design-system/tokens.css in espin086/ui-ux-designs- (dark theme).
// Change a value there first, then here, so the app and the designs stay in step.
enum Tokens {
    static let bg = Color(hex: 0x0d1117)
    static let surface = Color(hex: 0x161b22)
    static let border = Color(hex: 0x30363d)
    static let text = Color(hex: 0xe6edf3)
    static let textMuted = Color(hex: 0x9198a1)
    static let accent = Color(hex: 0x58a6ff)
    static let success = Color(hex: 0x3fb950)
    static let danger = Color(hex: 0xff7b72)

    static let radius: CGFloat = 8
    static let space1: CGFloat = 4
    static let space2: CGFloat = 8
    static let space3: CGFloat = 12
    static let space4: CGFloat = 16
    static let space6: CGFloat = 24
    static let space8: CGFloat = 32

    static let mono = Font.system(.body, design: .monospaced)
}

extension Color {
    init(hex: UInt32) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xff) / 255,
            green: Double((hex >> 8) & 0xff) / 255,
            blue: Double(hex & 0xff) / 255,
            opacity: 1
        )
    }
}
