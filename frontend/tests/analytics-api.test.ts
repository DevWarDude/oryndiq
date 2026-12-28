import assert from "node:assert/strict";
import test from "node:test";

import {
  getAnalyticsSummary,
  getDailyTraffic,
  getPopularPages,
  getTrafficSources,
  getCustomEvents,
  getEngagement,
} from "../src/features/analytics/api";

const siteId = "018f1234-1234-7890-abcd-123456789abc";

const range = {
  from: "2026-11-29",
  to: "2026-12-29",
};

const summary = {
  pageviews: 25,
  sessions: 10,
  customEvents: 6,
  totalEvents: 31,
};

const traffic = {
  date: "2026-12-28",
  ...summary,
};

const page = {
  path: "/projects",
  pageviews: 15,
  sessions: 8,
};

const source = {
  source: "github.com",
  referredPageviews: 12,
  sessions: 5,
};

const customEvent = {
  eventName: "installation_test",
  occurrences: 6,
  sessions: 3,
};

const engagement = {
  sessions: 10,
  engagedSessions: 7,
  averageObservedDurationSeconds: 42.5,
  engagementRate: 70,
};

type ReportCase = {
  report: string;
  ranked?: boolean;
  data: unknown;
  empty: unknown;
  invalid: unknown[];
  execute: (signal?: AbortSignal) => Promise<unknown>;
};

const cases: ReportCase[] = [
  {
    report: "summary",
    data: summary,
    empty: {
      pageviews: 0,
      sessions: 0,
      customEvents: 0,
      totalEvents: 0,
    },
    invalid: [
      {},
      [],
      { ...summary, pageviews: -1 },
      { ...summary, sessions: "10" },
      { ...summary, customEvents: 1.5 },
      { ...summary, totalEvents: null },
      {
        ...summary,
        totalEvents: Number.MAX_SAFE_INTEGER + 1,
      },
    ],
    execute: (signal) => getAnalyticsSummary(siteId, range, signal),
  },
  {
    report: "trends",
    data: [traffic],
    empty: [],
    invalid: [
      {},
      [{ ...traffic, date: "invalid" }],
      [{ ...traffic, date: "2026-02-30" }],
      [{ ...traffic, pageviews: -1 }],
      [traffic, null],
    ],
    execute: (signal) => getDailyTraffic(siteId, range, signal),
  },
  {
    report: "pages",
    ranked: true,
    data: [page],
    empty: [],
    invalid: [
      {},
      [{ ...page, path: "" }],
      [{ ...page, pageviews: -1 }],
      [{ ...page, sessions: "8" }],
    ],
    execute: (signal) =>
      getPopularPages(siteId, range, {
        limit: 10,
        signal,
      }),
  },
  {
    report: "sources",
    ranked: true,
    data: [source],
    empty: [],
    invalid: [
      {},
      [{ ...source, source: null }],
      [{ ...source, referredPageviews: -1 }],
      [{ ...source, sessions: 1.5 }],
    ],
    execute: (signal) =>
      getTrafficSources(siteId, range, {
        limit: 10,
        signal,
      }),
  },
  {
    report: "custom-events",
    ranked: true,
    data: [customEvent],
    empty: [],
    invalid: [
      {},
      [{ ...customEvent, eventName: "" }],
      [{ ...customEvent, occurrences: -1 }],
      [{ ...customEvent, sessions: "3" }],
    ],
    execute: (signal) =>
      getCustomEvents(siteId, range, {
        limit: 10,
        signal,
      }),
  },
  {
    report: "engagement",
    data: engagement,
    empty: {
      sessions: 0,
      engagedSessions: 0,
      averageObservedDurationSeconds: 0,
      engagementRate: 0,
    },
    invalid: [
      {},
      { ...engagement, sessions: -1 },
      { ...engagement, engagedSessions: 11 },
      {
        ...engagement,
        averageObservedDurationSeconds: -1,
      },
      { ...engagement, engagementRate: 101 },
      { ...engagement, engagementRate: -1 },
    ],
    execute: (signal) => getEngagement(siteId, range, signal),
  },
];

for (const entry of cases) {
  test(`retrieves ${entry.report} using the correct API contract`, async (t) => {
    const controller = new AbortController();

    const query = new URLSearchParams({
      from: range.from,
      to: range.to,
    });

    if (entry.ranked) {
      query.set("limit", "10");
    }

    t.mock.method(
      globalThis,
      "fetch",
      async (input: RequestInfo | URL, options?: RequestInit) => {
        assert.equal(
          input,
          `/api/sites/${siteId}/analytics/${entry.report}?${query}`,
        );

        assert.equal(options?.method, "GET");
        assert.equal(options?.signal, controller.signal);

        return Response.json(entry.data);
      },
    );

    assert.deepEqual(await entry.execute(controller.signal), entry.data);
  });

  test(`accepts empty ${entry.report} responses`, async (t) => {
    t.mock.method(globalThis, "fetch", async () => Response.json(entry.empty));

    assert.deepEqual(await entry.execute(), entry.empty);
  });

  test(`rejects malformed ${entry.report} responses`, async (t) => {
    let index = 0;

    t.mock.method(globalThis, "fetch", async () =>
      Response.json(entry.invalid[index++]),
    );

    for (const response of entry.invalid) {
      await assert.rejects(
        entry.execute(),
        {
          name: "ApiError",
          kind: "invalid-response",
        },
        JSON.stringify(response),
      );
    }
  });
}

for (const status of [401, 404]) {
  test(`preserves analytics HTTP ${status} errors`, async (t) => {
    t.mock.method(
      globalThis,
      "fetch",
      async () => new Response(null, { status }),
    );

    for (const entry of cases) {
      await assert.rejects(entry.execute(), {
        name: "ApiError",
        status,
      });
    }
  });
}

test("rejects invalid website identifiers before making requests", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected request.");
  });

  await assert.rejects(getAnalyticsSummary("../invalid", range), TypeError);

  assert.equal(mock.mock.callCount(), 0);
});

test("rejects invalid ranking limits before making requests", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected request.");
  });

  for (const limit of [0, -1, 101, 1.5, NaN]) {
    await assert.rejects(getPopularPages(siteId, range, { limit }), RangeError);

    await assert.rejects(
      getTrafficSources(siteId, range, { limit }),
      RangeError,
    );

    await assert.rejects(getCustomEvents(siteId, range, { limit }), RangeError);
  }

  assert.equal(mock.mock.callCount(), 0);
});

test("supports default ranking limits and valid limit boundaries", async (t) => {
  const expected = [null, "1", "100"];
  let requests = 0;

  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://localhost:3000");

    assert.equal(url.searchParams.get("limit"), expected[requests++]);

    return Response.json([]);
  });

  await getPopularPages(siteId, range);
  await getPopularPages(siteId, range, { limit: 1 });
  await getPopularPages(siteId, range, { limit: 100 });

  assert.equal(requests, 3);
});
