import test from "node:test";
import assert from "node:assert/strict";
import {
  comparePeriods,
  entropy,
  seriesStats,
  timeBins,
  deltaLabel,
} from "../dist/statistics.js";
import { distribution, emotions } from "../dist/data.js";
const record = (date, emotion = "CALM") => ({
  timestamp: date.getTime() / 1000,
  emotion,
});

test("adjacent periods use local calendar boundaries without overlap or future records", () => {
  const now = new Date(2026, 11, 5, 14);
  const records = [
    record(new Date(2026, 10, 28, 23, 59)),
    record(new Date(2026, 10, 29)),
    record(now, "HAPPY"),
    record(new Date(2026, 11, 5, 15)),
  ];
  const result = comparePeriods(records, 7, now);
  assert.equal(result.current.length, 2);
  assert.equal(result.previous.length, 1);
  assert.equal(result.activeDays, 2);
  assert.equal(result.rows.find((row) => row.emotion === "CALM").change, -50);
  assert.equal(result.rows.find((row) => row.emotion === "HAPPY").change, 50);
});
test("missing comparison data produces no invented change", () => {
  const now = new Date(2026, 11, 5, 14);
  assert.ok(
    comparePeriods([record(now)], 7, now).rows.every(
      (row) => row.change === null,
    ),
  );
  assert.ok(
    comparePeriods([record(new Date(2026, 10, 28))], 7, now).rows.every(
      (row) => row.change === null,
    ),
  );
  assert.equal(deltaLabel(null), "—");
  assert.equal(deltaLabel(-2.123), "-2.12 pp");
});
test("entropy describes label diversity with 3 bits for eight equal labels", () => {
  assert.equal(entropy([]), null);
  assert.ok(Math.abs(entropy([{ emotion: "CALM" }])) < 1e-10);
  assert.equal(
    entropy(Object.keys(emotions).map((emotion) => ({ emotion }))),
    3,
  );
  assert.equal(entropy([{ emotion: "CALM" }, { emotion: "HAPPY" }]), 1);
});
test("hourly bins stop at current hour and retain missing hours", () => {
  const now = new Date(2026, 11, 5, 10, 30);
  const bins = timeBins(
    [
      record(new Date(2026, 11, 5, 9)),
      record(new Date(2026, 11, 5, 10, 15)),
      record(new Date(2026, 11, 5, 10, 45)),
    ],
    1,
    now,
  );
  assert.equal(bins.length, 11);
  assert.equal(bins[8].entries.length, 0);
  assert.equal(bins[9].entries.length, 1);
  assert.equal(bins[10].entries.length, 1);
});
test("statistics exclude empty bins, include zero shares, and use equal bin weights", () => {
  const records = [...Array(9).fill({ emotion: "CALM" }), { emotion: "HAPPY" }];
  const bins = [records.slice(0, 9), records.slice(9), []].map((entries) => ({
    entries,
    distribution: distribution(entries),
  }));
  assert.deepEqual(seriesStats(bins, "CALM"), {
    high: 100,
    low: 0,
    mean: 50,
    sd: 50,
  });
  assert.equal(distribution(records)[0].percentage, 90);
  assert.deepEqual(seriesStats([], "CALM"), {
    high: null,
    low: null,
    mean: null,
    sd: null,
  });
});
test("daily bins retain the entire selected calendar window", () => {
  const now = new Date(2026, 11, 5, 12);
  const bins = timeBins([record(now)], 28, now);
  assert.equal(bins.length, 28);
  assert.equal(bins[0].date.getDate(), 8);
  assert.equal(bins[27].entries.length, 1);
  assert.equal(seriesStats(bins, "CALM").mean, 100);
});
