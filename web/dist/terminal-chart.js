import { emotions } from "./data.js";
import { empty } from "./charts.js";

export function drawTerminalChart(bins, selected, days) {
  const target = document.getElementById("overview-chart");
  const table = document.getElementById("overview-table");
  if (!bins.some((bin) => bin.entries.length)) {
    target.innerHTML = empty("No observations in this period.");
    table.textContent = "No data available.";
    return;
  }
  const width = Math.max(280, target.clientWidth),
    height = 300;
  const left = 14,
    right = 52,
    top = 18,
    baseline = 192,
    volumeTop = 225,
    volumeBottom = 270;
  const plotWidth = width - left - right,
    step = plotWidth / bins.length;
  const x = (i) => left + step * (i + 0.5);
  const y = (value) => baseline - ((baseline - top) * value) / 100;
  const volumeMax = Math.max(...bins.map((bin) => bin.entries.length));
  const values = bins.map((bin) =>
    bin.entries.length
      ? bin.distribution.find((row) => row.emotion === selected).percentage
      : null,
  );
  const dates = bins.map((bin) =>
    days === 1
      ? bin.date.toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      : bin.date.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
  );
  let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${emotions[selected].label} expression share from 0 to 100 percent, with observation volume below. Missing intervals have gaps. Inspect underlying data for exact values."><defs><linearGradient id="share-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity=".23"/><stop offset="100%" stop-color="var(--accent)" stop-opacity=".01"/></linearGradient></defs>`;
  for (const value of [0, 25, 50, 75, 100])
    svg += `<line x1="${left}" x2="${width - right}" y1="${y(value)}" y2="${y(value)}" class="grid-line"/><text x="${width - right + 10}" y="${y(value) + 4}">${value}%</text>`;
  for (let i = 0; i < bins.length; i++) {
    if (i % Math.ceil(bins.length / (width < 450 ? 4 : 7)) === 0)
      svg += `<line x1="${x(i)}" x2="${x(i)}" y1="${top}" y2="${volumeBottom}" class="grid-line vertical"/><text x="${x(i)}" y="${height - 8}" text-anchor="${i === 0 ? "start" : "middle"}">${dates[i]}</text>`;
  }
  let segment = [];
  function flush() {
    if (!segment.length) return;
    const points = segment.map((i) => `${x(i)},${y(values[i])}`).join(" ");
    if (segment.length > 1)
      svg += `<polygon points="${x(segment[0])},${baseline} ${points} ${x(segment.at(-1))},${baseline}" fill="url(#share-fill)"/><polyline points="${points}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>`;
    else
      svg += `<circle cx="${x(segment[0])}" cy="${y(values[segment[0]])}" r="3" fill="var(--accent)"/>`;
    segment = [];
  }
  values.forEach((value, i) => {
    if (value === null) flush();
    else segment.push(i);
  });
  flush();
  svg += `<line x1="${left}" x2="${width - right}" y1="${volumeTop - 12}" y2="${volumeTop - 12}" class="grid-line"/><text x="${left}" y="${volumeTop - 1}" class="volume-label">VOL · OBSERVATIONS</text><text x="${width - right + 10}" y="${volumeTop + 8}">${volumeMax}</text><text x="${width - right + 10}" y="${volumeBottom}">0</text>`;
  bins.forEach((bin, i) => {
    const barHeight =
      (bin.entries.length / volumeMax) * (volumeBottom - volumeTop - 8);
    const title = `${dates[i]} · ${values[i] === null ? "No observations" : `${values[i].toFixed(2)}% ${emotions[selected].label} · ${bin.entries.length} observations`}`;
    svg += `<g class="chart-point" tabindex="0" role="group" aria-label="${title}"><title>${title}</title><rect x="${x(i) - step * 0.34}" y="${volumeBottom - barHeight}" width="${Math.max(1, step * 0.68)}" height="${barHeight}" fill="var(--volume)"/><rect x="${x(i) - step / 2}" y="${top}" width="${step}" height="${volumeBottom - top}" fill="transparent"/><line class="crosshair" x1="${x(i)}" x2="${x(i)}" y1="${top}" y2="${volumeBottom}"/>${values[i] === null ? "" : `<circle class="point-dot" cx="${x(i)}" cy="${y(values[i])}" r="4" fill="var(--accent)"/>`}<g class="chart-tooltip"><rect x="${left + 6}" y="${top + 7}" width="${Math.min(330, plotWidth - 12)}" height="27" rx="3"/><text x="${left + 14}" y="${top + 25}">${title}</text></g></g>`;
  });
  target.innerHTML = svg + "</svg>";
  table.innerHTML = `<table><caption>${days === 1 ? "Hourly" : "Daily"} observations · local timezone · missing intervals excluded from mean and standard deviation</caption><thead><tr><th>Time</th><th>${emotions[selected].label} count</th><th>Total</th><th>Share</th></tr></thead><tbody>${bins.map((bin, i) => `<tr><td>${days === 1 ? dates[i] : bin.date.toLocaleDateString()}</td><td>${bin.distribution.find((row) => row.emotion === selected).count}</td><td>${bin.entries.length}</td><td>${values[i] === null ? "—" : values[i].toFixed(2) + "%"}</td></tr>`).join("")}</tbody></table>`;
}
