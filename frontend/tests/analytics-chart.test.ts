import assert from "node:assert/strict";
import test from "node:test";

import type { DailyTraffic } from "../src/features/analytics/api";

import {
  buildTrafficPlot,
  formatCount,
  formatTrafficDate,
  nearestTrafficIndex,
  trafficLabelIndices,
} from "../src/features/analytics/chart";

function row(date: string, pageviews: number, sessions = 0): DailyTraffic {
  return {
    date,
    pageviews,
    sessions,
    customEvents: 0,
    totalEvents: pageviews,
  };
}

test("orders daily traffic without mutating the original data", () => {
  const rows = [row("2026-12-28", 10), row("2026-12-27", 5)];

  const plot = buildTrafficPlot(rows, "pageviews");

  assert.equal(plot.points[0].date, "2026-12-27");

  assert.equal(rows[0].date, "2026-12-28");
});

test("switches chart metrics using actual backend values", () => {
  const rows = [row("2026-12-27", 20, 5), row("2026-12-28", 12, 8)];

  assert.deepEqual(
    buildTrafficPlot(rows, "pageviews").points.map((point) => point.value),
    [20, 12],
  );

  assert.deepEqual(
    buildTrafficPlot(rows, "sessions").points.map((point) => point.value),
    [5, 8],
  );
});

test("scales traffic points and creates a valid chart path", () => {
  const plot = buildTrafficPlot(
    [row("2026-12-27", 0), row("2026-12-28", 8)],
    "pageviews",
  );

  assert.equal(plot.line, "M 0 100 L 100 0");

  assert.deepEqual(plot.ticks, [8, 6, 4, 2, 0]);

  assert.ok(plot.area.endsWith("Z"));
});

test("handles empty zero-value and single-day datasets", () => {
  const empty = buildTrafficPlot([], "pageviews");

  assert.deepEqual(empty.points, []);
  assert.equal(empty.line, "");

  const zero = buildTrafficPlot(
    [row("2026-12-27", 0), row("2026-12-28", 0)],
    "pageviews",
  );

  assert.equal(zero.maximum, 0);

  assert.ok(zero.points.every((point) => point.y === 100));

  const single = buildTrafficPlot([row("2026-12-28", 5)], "pageviews");

  assert.equal(single.points[0].x, 50);
  assert.equal(single.area, "");
  assert.ok(Number.isFinite(single.points[0].y));
});

test("selects the nearest traffic point and clamps boundaries", () => {
  assert.equal(nearestTrafficIndex(0.5, 7), 3);

  assert.equal(nearestTrafficIndex(-1, 7), 0);

  assert.equal(nearestTrafficIndex(2, 7), 6);

  assert.equal(nearestTrafficIndex(0.5, 0), -1);

  assert.deepEqual(trafficLabelIndices(1), [0]);

  assert.deepEqual(trafficLabelIndices(7), [0, 2, 4, 6]);
});

test("formats counts and UTC calendar dates consistently", () => {
  assert.equal(formatCount(1234567), "1,234,567");

  assert.equal(formatTrafficDate("2026-12-28"), "Dec 28");
});
