import assert from "node:assert/strict";
import test from "node:test";

import { createQueryClient } from "../src/lib/query/query-client";

import {
  summaryQueryOptions,
  trafficQueryOptions,
  pagesQueryOptions,
  sourcesQueryOptions,
  eventsQueryOptions,
  engagementQueryOptions,
  type AnalyticsQueryScope,
} from "../src/features/analytics/queries";

const scope: AnalyticsQueryScope = {
  userId: "user-one",
  siteId: "018f1234-1234-7890-abcd-123456789abc",
  range: {
    from: "2026-12-22",
    to: "2026-12-29",
  },
};

test("isolates analytics caches by user, website, range, report and limit", () => {
  const keys = [
    summaryQueryOptions(scope).queryKey,
    summaryQueryOptions({
      ...scope,
      userId: "user-two",
    }).queryKey,
    summaryQueryOptions({
      ...scope,
      siteId: "another-website",
    }).queryKey,
    summaryQueryOptions({
      ...scope,
      range: {
        ...scope.range,
        from: "2026-12-25",
      },
    }).queryKey,
    trafficQueryOptions(scope).queryKey,
    pagesQueryOptions(scope, 10).queryKey,
    pagesQueryOptions(scope, 20).queryKey,
    sourcesQueryOptions(scope).queryKey,
    eventsQueryOptions(scope).queryKey,
    engagementQueryOptions(scope).queryKey,
  ];

  assert.equal(
    new Set(keys.map((key) => JSON.stringify(key))).size,
    keys.length,
  );

  for (const key of keys) {
    assert.equal(key[0], "private");
  }
});

test("executes scoped queries without sharing cached records", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  const summary = {
    pageviews: 20,
    sessions: 8,
    customEvents: 3,
    totalEvents: 23,
  };

  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, options?: RequestInit) => {
      assert.equal(
        input,
        `/api/sites/${scope.siteId}/analytics/summary?from=2026-12-22&to=2026-12-29`,
      );

      assert.ok(options?.signal);

      return Response.json(summary);
    },
  );

  assert.deepEqual(
    await client.fetchQuery(summaryQueryOptions(scope)),
    summary,
  );

  const other = summaryQueryOptions({
    ...scope,
    userId: "user-two",
  });

  assert.equal(client.getQueryData(other.queryKey), undefined);
});
