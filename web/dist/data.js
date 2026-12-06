export const emotions = {
  CALM: { label: "Calm", color: "#39d6a4", tint: "#e5eee9", face: "⌣" },
  HAPPY: { label: "Happy", color: "#f1bd62", tint: "#fbf0da", face: "◡" },
  SURPRISED: {
    label: "Surprised",
    color: "#ab98ef",
    tint: "#eee8f5",
    face: "o",
  },
  SAD: { label: "Sad", color: "#75a7ef", tint: "#e7eef7", face: "⌢" },
  CONFUSED: { label: "Confused", color: "#beca8b", tint: "#eef0e5", face: "∼" },
  ANGRY: { label: "Angry", color: "#f08084", tint: "#f7e6e2", face: "−" },
  FEAR: { label: "Fear", color: "#dc96c7", tint: "#f4e6ef", face: "o" },
  DISGUSTED: {
    label: "Disgusted",
    color: "#7bb7b9",
    tint: "#e6eeeb",
    face: "∼",
  },
};
export function normalizeEmotion(value) {
  return value === "DISGUST" ? "DISGUSTED" : value;
}
export function normalizeRecords(records) {
  return records
    .map((record) => ({
      ...record,
      timestamp: Number(record.timestamp),
      emotion: normalizeEmotion(record.emotion),
    }))
    .filter(
      (record) => Number.isFinite(record.timestamp) && emotions[record.emotion],
    )
    .sort((a, b) => b.timestamp - a.timestamp);
}
export function dayKey(timestamp) {
  const d = new Date(timestamp * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function inRange(records, days, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  return records.filter(
    (r) =>
      r.timestamp * 1000 >= start.getTime() &&
      r.timestamp * 1000 <= now.getTime(),
  );
}
export function distribution(records) {
  const counts = Object.fromEntries(
    Object.keys(emotions).map((key) => [key, 0]),
  );
  for (const record of records)
    if (record.emotion in counts) counts[record.emotion]++;
  return Object.entries(counts)
    .map(([emotion, count]) => ({
      emotion,
      count,
      percentage: records.length ? (count / records.length) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);
}
export function dailySeries(records, days, now = new Date()) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - days + index + 1);
    const key = dayKey(date.getTime() / 1000);
    const entries = records.filter((r) => dayKey(r.timestamp) === key);
    return { date, entries, distribution: distribution(entries) };
  });
}
export function demoRecords(now = new Date()) {
  const records = [];
  const keys = Object.keys(emotions);
  for (let day = 0; day < 56; day++) {
    const total = 38 + ((day * 17) % 51);
    const calm =
      0.37 + 0.16 * Math.sin(day * 0.63) + 0.07 * Math.cos(day * 1.7);
    const weights = [
      calm,
      0.2,
      0.09,
      0.09,
      0.07,
      0.06,
      0.05,
      Math.max(0.01, 0.44 - calm),
    ];
    const sum = weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < total; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - day);
      date.setHours(9 + Math.floor(i / 12), (i * 5) % 60, 0, 0);
      if (date > now) continue;
      let sample = (((i * 37 + day * 19 + 11) % 101) / 101) * sum;
      let index = 0;
      while (index < weights.length - 1 && sample >= weights[index])
        sample -= weights[index++];
      records.push({
        timestamp: date.getTime() / 1000,
        emotion: keys[index],
        created_at: date.toISOString(),
      });
    }
  }
  return normalizeRecords(records);
}
export function csv(records) {
  return [
    "timestamp,emotion,recorded_at",
    ...records.map(
      (r) =>
        `${r.timestamp},${r.emotion},${new Date(r.timestamp * 1000).toISOString()}`,
    ),
  ].join("\n");
}
