import SwiftUI

// The eight labels EmoTrack already stores (see CLAUDE.md in espin086/EmoTrack).
enum Emotion: String, CaseIterable, Identifiable, Codable {
    case calm = "CALM"
    case happy = "HAPPY"
    case surprised = "SURPRISED"
    case sad = "SAD"
    case confused = "CONFUSED"
    case angry = "ANGRY"
    case fear = "FEAR"
    case disgusted = "DISGUSTED"

    var id: String { rawValue }

    var color: Color {
        switch self {
        case .calm: Tokens.success
        case .happy: Color(hex: 0xd29922)
        case .surprised: Color(hex: 0xa371f7)
        case .sad: Tokens.accent
        case .confused: Color(hex: 0xe3b341)
        case .angry: Tokens.danger
        case .fear: Color(hex: 0xf778ba)
        case .disgusted: Color(hex: 0x56d4dd)
        }
    }
}

struct Observation: Identifiable, Codable {
    let id: UUID
    let timestamp: Date
    let emotion: Emotion
    /// nil in sample mode: no model ran, so no confidence is shown.
    let confidence: Double?
}
