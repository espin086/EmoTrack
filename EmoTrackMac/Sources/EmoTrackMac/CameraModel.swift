import AVFoundation
import Observation
import SwiftUI
import Vision

/// Owns the capture session and runs Apple Vision face detection on each frame.
/// Vision finds where the face is. It does not label emotions: that needs a
/// separate model (see ExpressionDetector below).
@MainActor
@Observable
final class CameraModel: NSObject {
    enum Status: Equatable {
        case idle, running, denied
        case failed(String)
    }

    private(set) var status: Status = .idle
    /// Normalized face box, Vision coordinates (origin bottom-left), or nil.
    private(set) var faceRect: CGRect?

    @ObservationIgnored nonisolated let session = AVCaptureSession()
    @ObservationIgnored private let frameQueue = DispatchQueue(label: "emotrack.camera.frames")
    @ObservationIgnored private var configured = false

    func start() async {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            break
        case .notDetermined:
            guard await AVCaptureDevice.requestAccess(for: .video) else {
                status = .denied
                return
            }
        default:
            status = .denied
            return
        }
        guard configureIfNeeded() else { return }
        let session = self.session
        frameQueue.async { session.startRunning() }
        status = .running
    }

    func stop() {
        let session = self.session
        frameQueue.async { session.stopRunning() }
        status = .idle
        faceRect = nil
    }

    private func configureIfNeeded() -> Bool {
        if configured { return true }
        guard let device = AVCaptureDevice.default(for: .video) else {
            status = .failed("No camera found.")
            return false
        }
        do {
            let input = try AVCaptureDeviceInput(device: device)
            session.beginConfiguration()
            session.sessionPreset = .medium
            guard session.canAddInput(input) else {
                session.commitConfiguration()
                status = .failed("Couldn't use this camera.")
                return false
            }
            session.addInput(input)
            let output = AVCaptureVideoDataOutput()
            output.alwaysDiscardsLateVideoFrames = true
            output.setSampleBufferDelegate(self, queue: frameQueue)
            guard session.canAddOutput(output) else {
                session.commitConfiguration()
                status = .failed("Couldn't read camera frames.")
                return false
            }
            session.addOutput(output)
            session.commitConfiguration()
            configured = true
            return true
        } catch {
            status = .failed(error.localizedDescription)
            return false
        }
    }
}

extension CameraModel: AVCaptureVideoDataOutputSampleBufferDelegate {
    nonisolated func captureOutput(
        _ output: AVCaptureOutput,
        didOutput sampleBuffer: CMSampleBuffer,
        from connection: AVCaptureConnection
    ) {
        let request = VNDetectFaceRectanglesRequest()
        let handler = VNImageRequestHandler(cmSampleBuffer: sampleBuffer, orientation: .up)
        try? handler.perform([request])
        let box = request.results?.first?.boundingBox
        Task { @MainActor [weak self] in
            self?.faceRect = box
        }
    }
}

/// Where emotion labels will come from. Sample mode uses SessionStore's random
/// generator. A real implementation wraps a Core ML classifier that takes the
/// cropped face and returns one of the eight Emotion labels with a confidence.
protocol ExpressionDetector {
    func detect(in sampleBuffer: CMSampleBuffer, face: CGRect) async -> (Emotion, Double)?
}

struct CameraPreview: NSViewRepresentable {
    let session: AVCaptureSession

    func makeNSView(context: Context) -> PreviewView {
        let view = PreviewView()
        view.previewLayer.session = session
        view.previewLayer.videoGravity = .resizeAspectFill
        return view
    }

    func updateNSView(_ nsView: PreviewView, context: Context) {}
}

final class PreviewView: NSView {
    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        layer = AVCaptureVideoPreviewLayer()
        wantsLayer = true
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    var previewLayer: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
}
