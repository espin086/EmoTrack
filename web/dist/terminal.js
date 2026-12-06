import { emotions } from "./data.js";
import {
  comparePeriods,
  deltaLabel,
  entropy,
  seriesStats,
  timeBins,
} from "./statistics.js";
import { drawTerminalChart } from "./terminal-chart.js";
const el = (id) => document.getElementById(id);
const num = (n) => n.toLocaleString();
const fixed = (n) => (n === null ? "—" : n.toFixed(2));
const direction = (n) =>
  n === null || n === 0 ? "neutral" : n > 0 ? "up" : "down";

export function renderTerminal(state) {
  const now = new Date();
  const { current, previous, rows, activeDays } = comparePeriods(
    state.records,
    state.chartDays,
    now,
  );
  const selected = rows.find((row) => row.emotion === state.selectedExpression);
  const bins = timeBins(current, state.chartDays, now);
  const stats = seriesStats(bins, selected.emotion);
  const label = emotions[selected.emotion].label;
  el("period-caption").textContent =
    `${state.chartDays === 1 ? "Today" : `Last ${state.chartDays} calendar days`} · includes partial today`;
  el("total-records").textContent = num(current.length);
  const countChange = current.length - previous.length;
  el("record-comparison").textContent = previous.length
    ? `${countChange >= 0 ? "+" : ""}${num(countChange)} vs previous period`
    : "No previous-period observations";
  el("top-emotion").textContent = current.length ? rows[0].emotion : "—";
  el("top-emotion-detail").textContent = current.length
    ? `${rows[0].percentage.toFixed(2)}% share · ${num(rows[0].count)} observations`
    : "No observations in this period";
  el("entropy-value").textContent = fixed(entropy(current));
  el("active-days").textContent = activeDays;
  el("active-days-unit").textContent = ` / ${state.chartDays}`;
  el("expression-ticker").innerHTML = Object.keys(emotions)
    .map((key) => {
      const row = rows.find((item) => item.emotion === key);
      return `<button class="ticker-item ${key === selected.emotion ? "selected" : ""}" data-expression="${key}" aria-pressed="${key === selected.emotion}"><span class="ticker-symbol"><i style="--expression-color:${emotions[key].color}"></i>${key}</span><strong>${current.length ? row.percentage.toFixed(2) + "%" : "—"}</strong><span class="ticker-delta ${direction(row.change)}">${deltaLabel(row.change)}</span></button>`;
    })
    .join("");
  el("selected-expression").textContent = selected.emotion;
  el("instrument-badge").textContent = selected.emotion.slice(0, 2);
  el("instrument-source").textContent = state.demo
    ? "Illustrative observations · local timestamps"
    : "AWS Rekognition labels · local timestamps";
  el("selected-share").textContent = current.length
    ? `${selected.percentage.toFixed(2)}%`
    : "—";
  el("selected-change").textContent = deltaLabel(selected.change);
  el("selected-change").className = direction(selected.change);
  el("series-statistics").innerHTML = [
    ["HIGH", stats.high, "%"],
    ["LOW", stats.low, "%"],
    ["MEAN", stats.mean, "%"],
    ["STD DEV", stats.sd, " pp"],
  ]
    .map(
      ([name, value, unit]) =>
        `<span>${name}<strong>${fixed(value)}${value === null ? "" : unit}</strong></span>`,
    )
    .join("");
  el("chart-period").textContent =
    state.chartDays === 1 ? "1H INTERVAL" : "1D INTERVAL";
  drawTerminalChart(bins, selected.emotion, state.chartDays);
  el("distribution").innerHTML =
    `<div class="ladder-head"><span>EXPRESSION</span><span>SHARE</span><span>Δ PP</span></div>` +
    rows
      .map(
        (row) =>
          `<button class="ladder-row ${row.emotion === selected.emotion ? "selected" : ""}" data-expression="${row.emotion}" aria-pressed="${row.emotion === selected.emotion}" aria-label="Analyze ${emotions[row.emotion].label}"><span class="depth-bar" style="width:${row.percentage}%;--expression-color:${emotions[row.emotion].color}"></span><span class="ladder-symbol"><i style="--expression-color:${emotions[row.emotion].color}"></i>${row.emotion}</span><strong>${current.length ? row.percentage.toFixed(2) + "%" : "—"}</strong><span class="${direction(row.change)}">${row.change === null ? "—" : `${row.change >= 0 ? "+" : ""}${row.change.toFixed(2)}`}</span></button>`,
      )
      .join("");
  el("recent-list").innerHTML = current.length
    ? current
        .slice(0, 6)
        .map((record) => {
          const date = new Date(record.timestamp * 1000);
          return `<tr><td><time datetime="${date.toISOString()}">${date.toLocaleTimeString(undefined, { hour12: false })}</time></td><td><span class="tape-expression"><i style="--expression-color:${emotions[record.emotion].color}"></i>${record.emotion}</span></td><td>${date.toLocaleDateString(undefined, { month: "short", day: "2-digit" })}</td><td><span class="source-tag">${state.demo ? "SAMPLE" : "LOCAL"}</span></td></tr>`;
        })
        .join("")
    : `<tr><td colspan="4" class="empty-cell">No observations in this period.</td></tr>`;
  el("summary-expression").textContent =
    `${label} · ${state.chartDays === 1 ? "hourly" : "daily"} frequency statistics`;
  const latest = current[0];
  el("statistical-summary").innerHTML = [
    [
      "Selected observations",
      `${num(selected.count)} / ${num(current.length)}`,
    ],
    [
      "Previous-period share",
      previous.length
        ? `${((previous.filter((r) => r.emotion === selected.emotion).length / previous.length) * 100).toFixed(2)}%`
        : "—",
    ],
    [
      "Nonempty time bins",
      `${bins.filter((bin) => bin.entries.length).length} / ${bins.length}`,
    ],
    [
      "Mean observations / active day",
      activeDays ? (current.length / activeDays).toFixed(1) : "—",
    ],
    [
      "Latest observation",
      latest
        ? new Date(latest.timestamp * 1000).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })
        : "—",
    ],
  ]
    .map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`)
    .join("");
}
