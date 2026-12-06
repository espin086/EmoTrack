import { dailySeries, distribution, emotions } from "./data.js";
import { icon } from "./icons.js";

export function empty(message = "No observations in this period.") {
  return `<div class="empty-state">${icon("trend")}<strong>${message}</strong><p>Start a camera session or explore the sample workspace.</p></div>`;
}
export function face(emotion) {
  return `<span class="emotion-face emotion-${emotion}" aria-hidden="true">${emotion.slice(0, 2)}</span>`;
}
export function drawChart(prefix, records, days) {
  const target = document.getElementById(`${prefix}-chart`);
  const legend = document.getElementById(`${prefix}-legend`);
  const table = document.getElementById(`${prefix}-table`);
  if (!records.length) {
    target.innerHTML = empty();
    legend.innerHTML = "";
    table.textContent = "No observations in this period.";
    return;
  }
  const series = dailySeries(records, days);
  const keys = Object.keys(emotions).filter((key) =>
    records.some((r) => r.emotion === key),
  );
  const width = Math.max(280, target.clientWidth - 40),
    height = 260,
    left = 39,
    right = 12,
    top = 16,
    bottom = 36;
  const chartHeight = height - top - bottom,
    step = (width - left - right) / days;
  const barWidth = Math.min(36, step * 0.54);
  let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Daily expression distribution over ${days} calendar days. Percent of observations per day. A data table follows.">`;
  for (const value of [0, 25, 50, 75, 100]) {
    const y = top + chartHeight * (1 - value / 100);
    svg += `<line x1="${left}" x2="${width - right}" y1="${y}" y2="${y}" stroke="var(--chart-grid)" stroke-dasharray="3 4"/><text x="${left - 10}" y="${y + 4}" text-anchor="end">${value === 100 ? "100%" : value}</text>`;
  }
  series.forEach((day, i) => {
    const x = left + i * step + step / 2;
    let y = top + chartHeight;
    const date = day.date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    svg += `<g class="bar-group"><title>${date}: ${day.entries.length} observations. ${day.distribution
      .filter((d) => d.count)
      .map((d) => `${emotions[d.emotion].label} ${d.percentage.toFixed(1)}%`)
      .join(", ")}</title>`;
    if (!day.entries.length)
      svg += `<circle cx="${x}" cy="${y - 2}" r="2" fill="var(--muted)"/>`;
    for (const key of keys) {
      const value = day.distribution.find((d) => d.emotion === key).percentage;
      const barHeight = (value / 100) * chartHeight;
      y -= barHeight;
      if (barHeight)
        svg += `<rect x="${x - barWidth / 2}" y="${y}" width="${barWidth}" height="${barHeight}" fill="${emotions[key].color}"/>`;
    }
    if (
      days <= 7 ||
      i % Math.ceil(days / (width < 400 ? 4 : 7)) === 0 ||
      i === days - 1
    ) {
      const label =
        days <= 7
          ? day.date.toLocaleDateString(undefined, {
              weekday: width < 400 ? "narrow" : "short",
            })
          : date;
      svg += `<text x="${x}" y="${height - 12}" text-anchor="middle">${label}</text>`;
    }
    svg += "</g>";
  });
  target.innerHTML = svg + "</svg>";
  legend.innerHTML = keys
    .map(
      (key) =>
        `<span class="legend-item"><svg width="8" height="8" aria-hidden="true"><rect width="8" height="8" rx="2" fill="${emotions[key].color}"/></svg>${emotions[key].label}</span>`,
    )
    .join("");
  table.innerHTML = `<table><caption class="muted">Daily counts in your browser’s local timezone</caption><thead><tr><th>Date</th><th>Observations</th>${keys.map((key) => `<th>${emotions[key].label}</th>`).join("")}</tr></thead><tbody>${series.map((day) => `<tr><td>${day.date.toLocaleDateString()}</td><td>${day.entries.length}</td>${keys.map((key) => `<td>${day.distribution.find((d) => d.emotion === key).count}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
export function drawDistribution(records) {
  const target = document.getElementById("distribution");
  if (!records.length) {
    target.innerHTML = empty("No observations yet.");
    return;
  }
  target.innerHTML = distribution(records)
    .filter((item) => item.count)
    .map((item) => {
      const emotion = emotions[item.emotion];
      return `<div class="distribution-row"><div class="distribution-label"><span><svg width="8" height="8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="${emotion.color}"/></svg>${emotion.label}</span><strong>${Math.round(item.percentage)}%</strong></div><svg viewBox="0 0 100 2" preserveAspectRatio="none" role="img" aria-label="${emotion.label}: ${item.percentage.toFixed(1)} percent, ${item.count} observations"><rect width="100" height="2" rx="1" fill="var(--raised)"/><rect width="${item.percentage}" height="2" rx="1" fill="${emotion.color}"/></svg></div>`;
    })
    .join("");
}
