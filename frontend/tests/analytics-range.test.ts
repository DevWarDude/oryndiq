import assert from "node:assert/strict";
import test from "node:test";

import {
  presetRange,
  inclusiveEnd,
  validateCustomRange,
  resolveAnalyticsPeriod,
  rangeStorageKey,
} from "../src/features/analytics/range";

const now = new Date("2026-12-28T23:59:00Z");

test("presets include today and use an exclusive end date", () => {
  assert.deepEqual(presetRange(1, now), {
    from: "2026-12-28",
    to: "2026-12-29",
  });

  assert.deepEqual(presetRange(7, now), {
    from: "2026-12-22",
    to: "2026-12-29",
  });

  assert.deepEqual(presetRange(30, now), {
    from: "2026-11-29",
    to: "2026-12-29",
  });

  assert.equal(
    (Date.parse(presetRange(90, now).to) -
      Date.parse(presetRange(90, now).from)) /
      86_400_000,
    90,
  );

  assert.equal(inclusiveEnd(presetRange(7, now)), "2026-12-28");
});

test("handles year boundaries and leap days", () => {
  assert.deepEqual(presetRange(7, new Date("2027-01-01T10:00:00Z")), {
    from: "2026-12-26",
    to: "2027-01-02",
  });

  assert.deepEqual(validateCustomRange("2024-02-29", "2024-02-29", now), {
    valid: true,
    range: {
      from: "2024-02-29",
      to: "2024-03-01",
    },
  });
});

test("enforces the 90-day inclusive range boundary", () => {
  const range = presetRange(90, now);

  assert.deepEqual(validateCustomRange(range.from, inclusiveEnd(range), now), {
    valid: true,
    range,
  });

  const previousDay = new Date(Date.parse(range.from) - 86_400_000)
    .toISOString()
    .slice(0, 10);

  assert.equal(
    validateCustomRange(previousDay, inclusiveEnd(range), now).valid,
    false,
  );
});

test("rejects invalid reversed and future custom dates", () => {
  const invalid = [
    ["", "2026-12-28"],
    ["2026-02-30", "2026-03-01"],
    ["2026-12-28", "2026-12-27"],
    ["2026-12-28", "2026-12-29"],
    ["2026-1-1", "2026-01-02"],
  ];

  for (const [from, through] of invalid) {
    assert.equal(validateCustomRange(from, through, now).valid, false);
  }
});

test("restores valid preferences and safely handles invalid storage", () => {
  for (const preference of [
    null,
    "invalid",
    { kind: "preset", days: 100 },
    {
      kind: "custom",
      from: "invalid",
      through: "2026-12-28",
    },
  ]) {
    assert.deepEqual(resolveAnalyticsPeriod(preference, now), {
      preference: {
        kind: "preset",
        days: 7,
      },
      range: presetRange(7, now),
    });
  }

  assert.deepEqual(
    resolveAnalyticsPeriod({ kind: "preset", days: 30 }, now).range,
    presetRange(30, now),
  );

  assert.notEqual(rangeStorageKey("user-one"), rangeStorageKey("user-two"));
});
