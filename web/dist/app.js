import { api } from "./api.js";
import { csv, demoRecords, emotions, normalizeRecords } from "./data.js";
import { hydrateIcons } from "./icons.js";
import { navigate, renderAll } from "./views.js";
import {
  openSession,
  setupCamera,
  stopCamera,
  setCaptureAvailable,
} from "./camera.js";
const el = (id) => document.getElementById(id);
const state = {
  demo: new URLSearchParams(location.search).get("demo") === "1",
  records: [],
  chartDays: 28,
  selectedExpression: "CALM",
  page: 0,
};
let samples = demoRecords(),
  loading = false,
  loadRevision = 0,
  liveLoaded = false;
hydrateIcons();
setupCamera();
document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  el("main").focus();
});
el("today-date").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
Object.entries(emotions).forEach(([value, emotion]) => {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = emotion.label;
  el("history-filter").append(option);
});
function notice(message, isError = false, retry = false) {
  el("notice").textContent = message;
  el("notice").hidden = !message;
  el("notice").classList.toggle("error", isError);
  if (retry) {
    const button = document.createElement("button");
    button.className = "text-button";
    button.textContent = "Retry";
    button.addEventListener("click", load);
    el("notice").append(button);
  }
}
function controls() {
  setCaptureAvailable(!loading && (state.demo || liveLoaded));
  [
    "start-session",
    "reflection-start",
    "export-csv",
    "export-json",
    "clear-data",
  ].forEach((id) => {
    el(id).disabled = loading || (!state.demo && !liveLoaded);
  });
}
async function load() {
  const revision = ++loadRevision;
  loading = true;
  controls();
  el("loading").hidden = false;
  notice("");
  try {
    const records = state.demo
      ? samples
      : normalizeRecords(await api.records());
    if (revision !== loadRevision) return;
    state.records = records;
    liveLoaded = !state.demo;
    renderAll(state);
  } catch (e) {
    if (revision === loadRevision) {
      state.records = [];
      liveLoaded = false;
      renderAll(state);
      notice(e.message, true, true);
    }
  } finally {
    if (revision === loadRevision) {
      loading = false;
      el("loading").hidden = true;
      controls();
    }
  }
}
el("switch-mode").addEventListener("click", () => {
  stopCamera();
  state.demo = !state.demo;
  configureCapture();
  state.page = 0;
  liveLoaded = false;
  state.records = [];
  renderAll(state);
  const url = new URL(location);
  if (state.demo) url.searchParams.set("demo", "1");
  else url.searchParams.delete("demo");
  history.replaceState(null, "", url);
  load();
});
function configureCapture() {
  const sessionDemo = state.demo;
  openSession(sessionDemo, (record) => {
    if (sessionDemo !== state.demo) return;
    state.records = normalizeRecords([
      record,
      ...state.records.filter((r) => r.timestamp !== record.timestamp),
    ]);
    if (state.demo) samples = state.records;
    renderAll(state);
  });
}
function start() {
  if (el("overview-view").hidden) {
    history.replaceState(null, "", "#overview");
    route();
  }
  el("session-dialog").scrollIntoView({ block: "start", behavior: "smooth" });
  el("session-dialog").focus({ preventScroll: true });
}
configureCapture();
el("start-session").addEventListener("click", start);
el("reflection-start").addEventListener("click", start);
document
  .querySelectorAll("[data-close]")
  .forEach((button) =>
    button.addEventListener("click", () => el(button.dataset.close).close()),
  );
["about-button", "footer-about"].forEach((id) =>
  el(id).addEventListener("click", () => el("about-dialog").showModal()),
);
document.querySelectorAll("[data-range]").forEach((button) =>
  button.addEventListener("click", () => {
    state.chartDays = Number(button.dataset.range);
    document.querySelectorAll("[data-range]").forEach((other) => {
      const selected = other === button;
      other.classList.toggle("selected", selected);
      other.setAttribute("aria-pressed", String(selected));
    });
    renderAll(state);
  }),
);
document
  .querySelectorAll("#expression-ticker, #distribution")
  .forEach((container) =>
    container.addEventListener("click", (event) => {
      const button = event.target.closest("[data-expression]");
      if (!button || !emotions[button.dataset.expression]) return;
      state.selectedExpression = button.dataset.expression;
      const expression = state.selectedExpression;
      renderAll(state);
      container
        .querySelector('[data-expression="' + expression + '"]')
        .focus({ preventScroll: true });
    }),
  );
el("trends-range").addEventListener("change", () => renderAll(state));
el("history-filter").addEventListener("change", () => {
  state.page = 0;
  renderAll(state);
});
el("previous-page").addEventListener("click", () => {
  state.page--;
  renderAll(state);
});
el("next-page").addEventListener("click", () => {
  state.page++;
  renderAll(state);
});
el("menu-toggle").addEventListener("click", () => {
  const open = el("sidebar").classList.toggle("open");
  el("menu-toggle").setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (event) => {
  if (
    !el("sidebar").contains(event.target) &&
    !el("menu-toggle").contains(event.target)
  ) {
    el("sidebar").classList.remove("open");
    el("menu-toggle").setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    el("sidebar").classList.remove("open");
    el("menu-toggle").setAttribute("aria-expanded", "false");
  }
});
function route() {
  stopCamera();
  navigate(location.hash.slice(1) || "overview");
  renderAll(state);
}
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => renderAll(state), 150);
});
window.addEventListener("hashchange", route);
route();
function download(format) {
  const contents =
    format === "csv"
      ? csv(state.records)
      : JSON.stringify(state.records, null, 2);
  const url = URL.createObjectURL(
    new Blob([contents], {
      type: format === "csv" ? "text/csv;charset=utf-8" : "application/json",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `emotrack-${state.demo ? "sample-" : ""}observations-${new Date().toISOString().slice(0, 10)}.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notice(
    `Your ${state.demo ? "sample " : ""}${format.toUpperCase()} export is ready.`,
  );
}
el("export-csv").addEventListener("click", () => download("csv"));
el("export-json").addEventListener("click", () => download("json"));
el("clear-data").addEventListener("click", () => {
  el("clear-description").textContent = state.demo
    ? "This clears only the illustrative observations in this tab. Your real database is untouched. Reload to restore the sample workspace."
    : "This permanently removes every observation from your local database. Download an export first if you want to keep a copy.";
  el("clear-dialog").showModal();
});
el("confirm-clear").addEventListener("click", async () => {
  el("confirm-clear").disabled = true;
  try {
    if (state.demo) samples = [];
    else await api.clear();
    state.records = [];
    state.page = 0;
    renderAll(state);
    el("clear-dialog").close();
    notice(
      state.demo
        ? "Sample observations cleared. Your real data was not changed."
        : "Your observations have been cleared.",
    );
  } catch (e) {
    el("clear-dialog").close();
    notice(e.message, true);
  } finally {
    el("confirm-clear").disabled = false;
  }
});
renderAll(state);
load();
