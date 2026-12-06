import { renderTerminal } from "./terminal.js";
import { emotions, inRange } from "./data.js";
import { drawChart, empty, face } from "./charts.js";
const byId = (id) => document.getElementById(id);
const number = (value) => value.toLocaleString();
const titles = {
  overview: [
    "Expression analytics",
    "Track expression frequency, distribution and change over time.",
    "Analytics",
  ],
  trends: [
    "Distribution analysis",
    "Compare daily expression composition across the selected period.",
    "Distributions",
  ],
  history: [
    "Observation log",
    "A closer look at your recorded facial-expression estimates.",
    "Observation history",
  ],
  settings: [
    "Workspace settings",
    "Manage your observations and understand how your data is used.",
    "Settings & data",
  ],
};
export function navigate(view) {
  if (!(view in titles)) view = "overview";
  document.querySelectorAll(".view").forEach((element) => {
    element.hidden = element.id !== `${view}-view`;
  });
  document.querySelectorAll("[data-view]").forEach((element) => {
    const active = element.dataset.view === view;
    element.classList.toggle("active", active);
    if (active) element.setAttribute("aria-current", "page");
    else element.removeAttribute("aria-current");
  });
  byId("page-title").replaceChildren(document.createTextNode(titles[view][0]));
  byId("page-subtitle").textContent = titles[view][1];
  byId("breadcrumb-current").textContent = titles[view][2];
  byId("sidebar").classList.remove("open");
  byId("menu-toggle").setAttribute("aria-expanded", "false");
  document.title = `EmoTrack · ${titles[view][2]}`;
}
export function updateMode(demo) {
  byId("mode-pill").textContent = demo ? "SAMPLE WORKSPACE" : "LOCAL WORKSPACE";
  byId("mode-description").textContent = demo
    ? "Illustrative observations · no camera or AWS connection."
    : "Live observations from your local EmoTrack database.";
  byId("switch-mode").textContent = demo
    ? "Use my data"
    : "Explore sample data";
  byId("profile-mode").textContent = demo ? "Sample data" : "Local data";
}
export function renderHistory(records, filter, page) {
  const filtered =
    filter === "all" ? records : records.filter((r) => r.emotion === filter);
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  page = Math.min(page, pages - 1);
  byId("history-count").textContent =
    `${number(filtered.length)} observations · times shown in ${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
  byId("history-rows").innerHTML = filtered
    .slice(page * 12, page * 12 + 12)
    .map((record) => {
      const date = new Date(record.timestamp * 1000);
      return `<tr><td>${face(record.emotion)}${emotions[record.emotion].label}</td><td>${date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</td><td>${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</td></tr>`;
    })
    .join("");
  byId("history-empty").innerHTML = filtered.length
    ? ""
    : empty("No matching observations.");
  byId("page-count").textContent = `Page ${page + 1} of ${pages}`;
  byId("previous-page").disabled = page === 0;
  byId("next-page").disabled = page >= pages - 1;
  return page;
}
export function renderAll(state) {
  updateMode(state.demo);
  renderTerminal(state);
  const days = Number(byId("trends-range").value);
  drawChart("trends", inRange(state.records, days), days);
  state.page = renderHistory(
    state.records,
    byId("history-filter").value,
    state.page,
  );
  byId("export-count").textContent =
    `${number(state.records.length)} ${state.demo ? "sample " : ""}observations available to export.`;
}
