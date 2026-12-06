import { distribution, emotions } from "./data.js";
const el = (id) => document.getElementById(id);
let savedRecords = new Set();
let readings = [],
  saved = 0,
  clock,
  startedAt = 0,
  sample = false;

function elapsed() {
  const seconds = Math.floor((Date.now() - startedAt) / 1000);
  el("live-elapsed").textContent =
    `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
export function setSessionActive(active) {
  clearInterval(clock);
  el("session-dialog").dataset.running = String(active);
  el("capture-mode-badge").textContent = active
    ? sample
      ? "SAMPLE RUNNING"
      : "CAMERA LIVE"
    : sample
      ? "SAMPLE MODE"
      : "CAMERA OFF";
  el("live-signal-state").textContent = active
    ? sample
      ? "SIMULATED SIGNAL"
      : "WAITING FOR ANALYSIS"
    : "SESSION IDLE";
  if (active) {
    startedAt = Date.now();
    elapsed();
    clock = setInterval(elapsed, 1000);
  }
}
export function resetSession(demo) {
  setSessionActive(false);
  sample = demo;
  readings = [];
  savedRecords = new Set();
  saved = 0;
  el("live-expression").textContent = "WAITING";
  el("live-confidence").textContent = "—";
  el("live-confidence-meter").value = 0;
  el("live-observations").textContent = "0";
  el("live-saved").textContent = "0";
  el("live-elapsed").textContent = "00:00";
  el("live-updated").textContent = "No observations yet";
  el("live-expression").dataset.expression = "";
  el("session-dialog").dataset.sample = String(demo);
  el("camera-placeholder-title").textContent = demo
    ? "Preview the live experience"
    : "Your camera feed appears here";
  el("camera-placeholder-description").textContent = demo
    ? "Run the simulation, or choose Use my data to connect your camera."
    : "Enable the camera below to see your feed and live expression estimates.";
  el("live-bars").innerHTML = Object.keys(emotions)
    .map(
      (key) =>
        `<div class="live-bar" data-expression="${key}"><span>${key}</span><progress id="live-bar-${key}" max="100" value="0" aria-label="${emotions[key].label} share of this session"></progress><strong id="live-value-${key}">—</strong></div>`,
    )
    .join("");
  drawStream();
  setSessionActive(false);
}
function drawStream() {
  const recent = readings.slice(-24),
    keys = Object.keys(emotions);
  let svg = `<svg viewBox="0 0 550 125" role="img" aria-label="Last ${recent.length} expression observations in sequence. Each row is an expression label, not intensity.">`;
  keys.forEach((key, i) => {
    svg += `<text x="0" y="${15 + i * 14}">${key.slice(0, 3)}</text><line class="grid-line" x1="36" x2="548" y1="${12 + i * 14}" y2="${12 + i * 14}"/>`;
  });
  recent.forEach((record, i) => {
    const x = 48 + i * 21,
      y = 12 + keys.indexOf(record.emotion) * 14;
    svg += `<circle class="${i === recent.length - 1 ? "stream-new" : ""}" cx="${x}" cy="${y}" r="4" fill="${emotions[record.emotion].color}"><title>${emotions[record.emotion].label} · ${new Date(record.timestamp * 1000).toLocaleTimeString()}</title></circle>`;
  });
  el("live-stream").innerHTML = svg + "</svg>";
}
export function recordReading(record, confidence = null) {
  readings.push(record);
  el("live-expression").textContent = record.emotion;
  el("live-expression").dataset.expression = record.emotion;
  const value =
    typeof confidence === "number" && Number.isFinite(confidence)
      ? Math.max(0, Math.min(100, confidence))
      : null;
  el("live-confidence").textContent =
    value === null ? "—" : `${value.toFixed(1)}%`;
  el("live-confidence-meter").value = value ?? 0;
  el("live-observations").textContent = String(readings.length);
  el("live-updated").textContent =
    `Updated ${new Date(record.timestamp * 1000).toLocaleTimeString()}`;
  el("live-signal-state").textContent = sample
    ? "SIMULATED SIGNAL"
    : "EXPRESSION DETECTED";
  distribution(readings).forEach((row) => {
    el(`live-bar-${row.emotion}`).value = row.percentage;
    el(`live-value-${row.emotion}`).textContent =
      `${Math.round(row.percentage)}%`;
  });
  drawStream();
}
export function markSaved(record) {
  if (!readings.includes(record) || savedRecords.has(record)) return;
  savedRecords.add(record);
  el("live-saved").textContent = String(++saved);
}
export function noFace() {
  el("live-expression").textContent = "NO FACE";
  el("live-expression").dataset.expression = "";
  el("live-confidence").textContent = "—";
  el("live-confidence-meter").value = 0;
  el("live-signal-state").textContent = "WAITING FOR A FACE";
}
