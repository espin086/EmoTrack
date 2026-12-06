import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeRecords,
  inRange,
  distribution,
  dailySeries,
  csv,
  demoRecords,
} from "../dist/data.js";

test("calendar periods include local midnight and exclude future observations", () => {
  const now = new Date(2026, 11, 5, 14, 0, 0);
  const records = [
    new Date(2026, 11, 5, 0),
    new Date(2026, 11, 4, 23, 59),
    new Date(2026, 11, 5, 15),
  ].map((date) => ({ timestamp: date.getTime() / 1000, emotion: "CALM" }));
  assert.equal(inRange(records, 1, now).length, 1);
  assert.equal(inRange(records, 2, now).length, 2);
});
test("weekly distribution weights every observation, not the final day per label", () => {
  const records = [
    ...Array(8).fill({ emotion: "HAPPY" }),
    ...Array(2).fill({ emotion: "SAD" }),
  ];
  const values = distribution(records);
  assert.equal(values.find((item) => item.emotion === "HAPPY").percentage, 80);
  assert.equal(values.find((item) => item.emotion === "SAD").percentage, 20);
  assert.equal(
    values.reduce((sum, item) => sum + item.percentage, 0),
    100,
  );
});
test("old DISGUST labels normalize and invalid data is excluded", () => {
  assert.deepEqual(
    normalizeRecords([
      { timestamp: 3, emotion: "DISGUST" },
      { timestamp: 1, emotion: "UNKNOWN" },
      { timestamp: "bad", emotion: "CALM" },
    ]),
    [{ timestamp: 3, emotion: "DISGUSTED" }],
  );
});
test("empty days remain empty rather than carrying an expression forward", () => {
  const now = new Date(2026, 11, 5, 12);
  const series = dailySeries(
    [{ timestamp: now.getTime() / 1000, emotion: "HAPPY" }],
    7,
    now,
  );
  assert.equal(series.length, 7);
  assert.equal(series.filter((day) => day.entries.length === 0).length, 6);
  assert.equal(series[6].distribution[0].percentage, 100);
});
test("sample records are deterministic and never future dated", () => {
  const now = new Date(2026, 11, 5, 10);
  assert.deepEqual(demoRecords(now), demoRecords(now));
  assert.ok(demoRecords(now).every((r) => r.timestamp <= now.getTime() / 1000));
});
test("CSV includes headers even for empty exports and stable ISO timestamps", () => {
  assert.equal(csv([]), "timestamp,emotion,recorded_at");
  assert.equal(
    csv([{ timestamp: 0, emotion: "CALM" }]).split("\n")[1],
    "0,CALM,1970-01-01T00:00:00.000Z",
  );
});
