import assert from "node:assert/strict";
import test from "node:test";

import {
  pageRankingRows,
  sourceRankingRows,
  buildRankingBars,
} from "../src/features/analytics/ranking";

test("maps popular pages without confusing views and sessions", () => {
  assert.deepEqual(
    pageRankingRows([
      {
        path: "/projects",
        pageviews: 20,
        sessions: 8,
      },
    ]),
    [
      {
        label: "/projects",
        count: 20,
        sessions: 8,
      },
    ],
  );
});

test("maps traffic sources using referred pageviews", () => {
  assert.deepEqual(
    sourceRankingRows([
      {
        source: "github.com",
        referredPageviews: 15,
        sessions: 5,
      },
    ]),
    [
      {
        label: "github.com",
        count: 15,
        sessions: 5,
      },
    ],
  );
});

test("calculates bar widths relative to the highest count", () => {
  const ranked = buildRankingBars([
    { label: "/", count: 20, sessions: 10 },
    { label: "/about", count: 10, sessions: 7 },
    { label: "/contact", count: 5, sessions: 3 },
  ]);

  assert.deepEqual(
    ranked.map((row) => row.width),
    [100, 50, 25],
  );
});

test("handles empty reports and zero counts", () => {
  assert.deepEqual(pageRankingRows([]), []);
  assert.deepEqual(sourceRankingRows([]), []);
  assert.deepEqual(buildRankingBars([]), []);

  assert.equal(
    buildRankingBars([
      {
        label: "/",
        count: 0,
        sessions: 0,
      },
    ])[0].width,
    0,
  );
});

test("preserves report ordering and original data", () => {
  const rows = [
    { label: "/about", count: 5, sessions: 3 },
    { label: "/", count: 10, sessions: 7 },
  ];

  const original = structuredClone(rows);
  const ranked = buildRankingBars(rows);

  assert.deepEqual(rows, original);

  assert.deepEqual(
    ranked.map((row) => row.label),
    ["/about", "/"],
  );

  assert.deepEqual(
    ranked.map((row) => row.width),
    [50, 100],
  );
});
