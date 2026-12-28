import assert from "node:assert/strict";
import test from "node:test";

import {
  resolveTrackerOrigin,
  buildTrackingCode,
  recentTrackingRange,
  getTrackingActivity,
} from "../src/features/sites/installation";

const siteId = "018f1234-1234-7890-abcd-123456789abc";
const trackingId = "550e8400-e29b-41d4-a716-446655440000";

const range = {
  from: "2026-11-29",
  to: "2026-12-29",
};

test("accepts secure and local tracker origins", () => {
  assert.equal(
    resolveTrackerOrigin("https://analytics.example.com/"),
    "https://analytics.example.com",
  );

  assert.equal(
    resolveTrackerOrigin("http://127.0.0.1:5249"),
    "http://127.0.0.1:5249",
  );
});

test("rejects unsafe tracker origins", () => {
  for (const origin of [
    undefined,
    "",
    "http://example.com",
    "javascript:alert(1)",
    "https://user:password@example.com",
    "https://example.com/tracker.js",
    "https://example.com?token=123",
    "https://example.com#fragment",
  ]) {
    assert.equal(resolveTrackerOrigin(origin), null);
  }
});

test("generates valid installation snippets", () => {
  const code = buildTrackingCode("https://analytics.example.com", trackingId);

  assert.ok(code);
  assert.ok(code.html.includes("/tracker.js"));
  assert.ok(code.html.includes(`data-site="${trackingId}"`));
  assert.ok(code.html.includes("defer"));
  assert.ok(code.nextjs.includes('strategy="afterInteractive"'));
  assert.equal(code.isLocal, false);

  assert.equal(
    buildTrackingCode("http://127.0.0.1:5249", trackingId)?.isLocal,
    true,
  );
});

test("rejects invalid tracking identifiers", () => {
  for (const id of ["", "invalid", "00000000-0000-0000-0000-000000000000"]) {
    assert.equal(buildTrackingCode("https://example.com", id), null);
  }
});

test("calculates the correct UTC tracking range", () => {
  assert.deepEqual(
    recentTrackingRange(new Date("2026-12-28T23:59:00Z")),
    range,
  );

  assert.deepEqual(recentTrackingRange(new Date("2027-01-01T12:00:00Z")), {
    from: "2026-12-03",
    to: "2027-01-02",
  });
});

test("retrieves recorded tracking activity", async (t) => {
  const controller = new AbortController();

  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, options?: RequestInit) => {
      assert.equal(
        input,
        `/api/sites/${siteId}/analytics/summary?from=${range.from}&to=${range.to}`,
      );

      assert.equal(options?.method, "GET");
      assert.equal(options?.signal, controller.signal);

      return Response.json({ totalEvents: 12 });
    },
  );

  assert.deepEqual(
    await getTrackingActivity(siteId, range, controller.signal),
    { totalEvents: 12 },
  );
});

test("accepts zero recorded events", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ totalEvents: 0 }),
  );

  assert.deepEqual(await getTrackingActivity(siteId, range), {
    totalEvents: 0,
  });
});

test("rejects malformed activity responses", async (t) => {
  const responses = [
    {},
    { totalEvents: -1 },
    { totalEvents: 1.5 },
    { totalEvents: "12" },
  ];

  let index = 0;

  t.mock.method(globalThis, "fetch", async () =>
    Response.json(responses[index++]),
  );

  for (const response of responses) {
    await assert.rejects(
      getTrackingActivity(siteId, range),
      { name: "ApiError", kind: "invalid-response" },
      JSON.stringify(response),
    );
  }
});

test("preserves unauthorized activity errors", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 401 }),
  );

  await assert.rejects(getTrackingActivity(siteId, range), {
    name: "ApiError",
    status: 401,
  });
});
