import assert from "node:assert/strict";
import test from "node:test";

import {
  engagementDisplay,
  formatEngagementRate,
  formatObservedDuration,
} from "../src/features/analytics/engagement";

import { eventRankingRows } from "../src/features/analytics/ranking";

test("maps custom events without confusing occurrences and sessions", () => {
  assert.deepEqual(
    eventRankingRows([
      {
        eventName: "installation_test",
        occurrences: 12,
        sessions: 4,
      },
    ]),
    [
      {
        label: "installation_test",
        count: 12,
        sessions: 4,
      },
    ],
  );

  assert.deepEqual(eventRankingRows([]), []);
});

test("formats percentage values from the backend correctly", () => {
  assert.equal(formatEngagementRate(70), "70%");
  assert.equal(formatEngagementRate(33.33), "33.33%");
  assert.equal(formatEngagementRate(100), "100%");
  assert.equal(formatEngagementRate(0), "0%");
});

test("preserves short observed durations", () => {
  assert.equal(formatObservedDuration(0), "0s");
  assert.equal(formatObservedDuration(0.25), "0.25s");
  assert.equal(formatObservedDuration(42.5), "42.5s");
});

test("formats longer observed durations", () => {
  assert.equal(formatObservedDuration(60), "1m 0s");
  assert.equal(formatObservedDuration(125), "2m 5s");
  assert.equal(formatObservedDuration(3661), "1h 1m 1s");
});

test("distinguishes missing sessions from zero engagement", () => {
  assert.deepEqual(
    engagementDisplay({
      sessions: 0,
      engagedSessions: 0,
      engagementRate: 0,
      averageObservedDurationSeconds: 0,
    }),
    {
      sessions: "0",
      engagedSessions: "0",
      rate: "—",
      duration: "—",
    },
  );

  assert.deepEqual(
    engagementDisplay({
      sessions: 1,
      engagedSessions: 0,
      engagementRate: 0,
      averageObservedDurationSeconds: 0,
    }),
    {
      sessions: "1",
      engagedSessions: "0",
      rate: "0%",
      duration: "0s",
    },
  );
});

test("displays populated engagement metrics correctly", () => {
  assert.deepEqual(
    engagementDisplay({
      sessions: 10,
      engagedSessions: 7,
      engagementRate: 70,
      averageObservedDurationSeconds: 42.5,
    }),
    {
      sessions: "10",
      engagedSessions: "7",
      rate: "70%",
      duration: "42.5s",
    },
  );
});
