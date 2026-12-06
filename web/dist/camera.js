import {
  resetSession,
  setSessionActive,
  recordReading,
  markSaved,
  noFace,
} from "./live-session.js";
import { api } from "./api.js";
import { emotions, normalizeEmotion } from "./data.js";
const el = (id) => document.getElementById(id);
let stream,
  timer,
  controller,
  running = false,
  pending = null,
  onRecord,
  sample = false,
  sampleIndex = 0,
  generation = 0,
  available = true;
const error = (message) => {
  el("camera-error").hidden = !message;
  el("camera-error").textContent = message;
};
function state(active) {
  setSessionActive(active);
  el("camera-start").hidden = active;
  el("camera-stop").hidden = !active;
  el("camera-consent").hidden = active || sample;
  el("camera-status").hidden = !active;
  el("camera-placeholder").hidden = active && !sample;
}
function refreshRecovery() {
  if (running) return;
  el("retry-save").hidden = sample || !pending;
  el("camera-start").disabled =
    !available ||
    (!sample && (!el("consent-checkbox").checked || Boolean(pending)));
}
export function setCaptureAvailable(value) {
  available = value;
  refreshRecovery();
}
export function stopCamera() {
  generation++;
  running = false;
  clearTimeout(timer);
  controller?.abort();
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  el("camera-video").srcObject = null;
  el("camera-video").hidden = true;
  state(false);
  refreshRecovery();
}
export function openSession(demo, callback) {
  stopCamera();
  sample = demo;
  resetSession(demo);
  onRecord = callback;
  sampleIndex = 0;
  el("session-dialog").classList.toggle("sample-session", demo);
  el("session-title").textContent = demo
    ? "Live expression simulator"
    : "Camera & live expressions";
  el("session-intro").textContent = demo
    ? "Preview the live dashboard. Sample mode uses no camera or AWS."
    : "Your camera feed and expression estimates, side by side.";
  el("camera-start").textContent = demo
    ? "Run sample session"
    : "Enable camera & start";
  el("camera-stop").textContent = demo ? "Stop simulation" : "Stop camera";
  el("consent-checkbox").checked = false;
  refreshRecovery();
  el("session-result").textContent =
    !demo && pending
      ? "One observation has not been confirmed saved. Retry before starting another session."
      : "Facial expressions don’t tell us exactly how you feel.";
  el("retry-save").hidden = demo || !pending;
  error("");
  state(false);
  refreshRecovery();
}
async function tick(token) {
  if (!running || token !== generation) return;
  const recordCallback = onRecord;
  try {
    if (sample) {
      const emotion = ["CALM", "HAPPY", "CALM", "SURPRISED"][sampleIndex++ % 4];
      el("session-result").textContent =
        `Sample expression: ${emotions[emotion].label}. Added to sample workspace only.`;
      const record = { timestamp: Date.now() / 1000, emotion };
      recordReading(record);
      markSaved(record);
      onRecord(record);
    } else {
      const video = el("camera-video");
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = Math.round((640 * video.videoHeight) / video.videoWidth);
      canvas
        .getContext("2d")
        .drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.8),
      );
      if (!blob)
        throw new Error(
          "The camera could not capture a frame. Stop and try again.",
        );
      if (!running || token !== generation) return;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      let result;
      try {
        result = await api.detect(blob, controller.signal);
      } finally {
        clearTimeout(timeout);
      }
      if (!running || token !== generation) return;
      const emotion = normalizeEmotion(result.emotion);
      if (emotion === "NO FACE") {
        noFace();
        el("session-result").textContent =
          "No face detected. Try facing the camera in even lighting.";
      } else if (emotions[emotion]) {
        const saving = {
          record: { timestamp: Date.now() / 1000, emotion },
          callback: recordCallback,
        };
        recordReading(saving.record, result.confidence);
        pending = saving;
        await api.save(saving.record);
        markSaved(saving.record);
        saving.callback(saving.record);
        if (pending === saving) pending = null;
        refreshRecovery();
        if (!running || token !== generation) return;
        el("session-result").textContent =
          `${emotions[emotion].label} expression · Model confidence ${Number(result.confidence).toFixed(1)}% · Observation saved`;
      } else
        throw new Error(
          "The analyzer returned an unknown expression. Please try again.",
        );
    }
    if (running && token === generation)
      timer = setTimeout(() => tick(token), 5000);
  } catch (e) {
    if (token !== generation) {
      refreshRecovery();
      if (pending && !sample) {
        error(e.message);
        el("session-result").textContent =
          "The latest observation is kept in this tab. Retry saving before closing the page.";
      }
      return;
    }
    stopCamera();
    error(e.message);
    el("retry-save").hidden = sample || !pending;
    refreshRecovery();
    if (pending)
      el("session-result").textContent =
        "The latest observation is kept in this tab. Retry saving before closing the page.";
  }
}
export function setupCamera() {
  el("consent-checkbox").addEventListener("change", () => {
    refreshRecovery();
  });
  el("camera-start").addEventListener("click", async () => {
    if (
      !available ||
      running ||
      (!sample && (pending || !el("consent-checkbox").checked))
    )
      return;
    error("");
    el("camera-start").disabled = true;
    const token = ++generation;
    resetSession(sample);
    el("camera-stop").hidden = false;
    el("capture-mode-badge").textContent = sample
      ? "STARTING SAMPLE"
      : "WAITING FOR CAMERA";
    try {
      if (!sample) {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Camera access needs localhost or a secure HTTPS connection.",
          );
        if (!el("consent-checkbox").checked) return;
        const acquired = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
          audio: false,
        });
        if (token !== generation) {
          acquired.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = acquired;
        const video = el("camera-video");
        video.srcObject = stream;
        video.hidden = false;
        await video.play();
        if (token !== generation || !stream) return;
        stream.getVideoTracks()[0].addEventListener(
          "ended",
          () => {
            stopCamera();
            error("The camera disconnected. Reconnect it, then try again.");
          },
          { once: true },
        );
      }
      if (token !== generation) return;
      running = true;
      state(true);
      el("camera-status").textContent = sample
        ? "SAMPLE SIMULATION"
        : "CAMERA ACTIVE · AWS ANALYSIS";
      tick(token);
    } catch (e) {
      if (token !== generation) return;
      stopCamera();
      error(
        e.name === "NotAllowedError"
          ? "Camera permission was declined. Allow access in your browser settings, then try again."
          : e.message,
      );
    }
  });
  el("camera-stop").addEventListener("click", () => {
    stopCamera();
    el("session-result").textContent = sample
      ? "Simulation stopped. Session results remain below."
      : "Session stopped. Your camera is off.";
  });
  el("retry-save").addEventListener("click", async () => {
    if (sample || !pending) return;
    const retrying = pending;
    const token = generation;
    el("retry-save").disabled = true;
    try {
      const records = await api.records();
      if (
        !records.some(
          (r) =>
            r.timestamp === retrying.record.timestamp &&
            normalizeEmotion(r.emotion) === retrying.record.emotion,
        )
      )
        await api.save(retrying.record);
      markSaved(retrying.record);
      retrying.callback(retrying.record);
      if (pending === retrying) pending = null;
      if (sample || token !== generation) return;
      el("retry-save").hidden = true;
      error("");
      el("session-result").textContent =
        "Observation saved. You can start another session.";
      refreshRecovery();
    } catch (e) {
      if (!sample && token === generation) error(e.message);
    } finally {
      el("retry-save").disabled = false;
    }
  });
  window.addEventListener("pagehide", stopCamera);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopCamera();
  });
}
