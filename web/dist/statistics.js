import { dailySeries, dayKey, distribution, inRange } from "./data.js";

export function comparePeriods(records, days, now = new Date()) {
  const boundary = new Date(now);
  boundary.setHours(0, 0, 0, 0);
  boundary.setDate(boundary.getDate() - days + 1);
  const previousStart = new Date(boundary);
  previousStart.setDate(previousStart.getDate() - days);
  const current = inRange(records, days, now);
  const previous = records.filter(
    (record) =>
      record.timestamp * 1000 >= previousStart &&
      record.timestamp * 1000 < boundary,
  );
  const prior = distribution(previous);
  const rows = distribution(current).map((row) => ({
    ...row,
    change:
      previous.length && current.length
        ? row.percentage -
          prior.find((item) => item.emotion === row.emotion).percentage
        : null,
  }));
  return {
    current,
    previous,
    rows,
    activeDays: new Set(current.map((record) => dayKey(record.timestamp))).size,
  };
}

export function entropy(records) {
  if (!records.length) return null;
  return -distribution(records).reduce((sum, row) => {
    const p = row.count / records.length;
    return p ? sum + p * Math.log2(p) : sum;
  }, 0);
}

export function timeBins(records, days, now = new Date()) {
  if (days !== 1) return dailySeries(inRange(records, days, now), days, now);
  const today = inRange(records, 1, now);
  return Array.from({ length: now.getHours() + 1 }, (_, hour) => {
    const date = new Date(now);
    date.setHours(hour, 0, 0, 0);
    const entries = today.filter(
      (record) => new Date(record.timestamp * 1000).getHours() === hour,
    );
    return { date, entries, distribution: distribution(entries) };
  });
}

export function seriesStats(bins, selected) {
  const values = bins
    .filter((bin) => bin.entries.length)
    .map(
      (bin) =>
        bin.distribution.find((row) => row.emotion === selected).percentage,
    );
  if (!values.length) return { high: null, low: null, mean: null, sd: null };
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return {
    high: Math.max(...values),
    low: Math.min(...values),
    mean,
    sd: Math.sqrt(variance),
  };
}

export function deltaLabel(value) {
  return value === null
    ? "—"
    : `${value >= 0 ? "+" : ""}${value.toFixed(2)} pp`;
}
