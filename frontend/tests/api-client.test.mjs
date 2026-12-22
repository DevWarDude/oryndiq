import assert from "node:assert/strict";
import test from "node:test";

import { ApiError, apiGet } from "../src/lib/api/client.ts";

function decodeSummary(data) {
  if (
    typeof data !== "object" ||
    data === null ||
    typeof data.pageviews !== "number"
  ) {
    throw new Error("Invalid summary.");
  }

  return data;
}

test("returns validated API data and encodes query parameters", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/sites?search=hello+world");
    assert.equal(options.method, "GET");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");

    return Response.json({
      pageviews: 42,
    });
  });

  const result = await apiGet("/api/sites", {
    query: {
      search: "hello world",
    },
    decode: decodeSummary,
  });

  assert.deepEqual(result, {
    pageviews: 42,
  });
});

test("preserves unauthorized HTTP status", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    return new Response(null, {
      status: 401,
    });
  });

  await assert.rejects(
    apiGet("/api/auth/me", {
      decode: (data) => data,
    }),
    (error) =>
      error instanceof ApiError &&
      error.kind === "http" &&
      error.status === 401,
  );
});

test("rejects invalid response data", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    return Response.json({
      pageviews: "invalid",
    });
  });

  await assert.rejects(
    apiGet("/api/sites", {
      decode: decodeSummary,
    }),
    (error) => error instanceof ApiError && error.kind === "invalid-response",
  );
});

test("rejects unexpected HTML responses", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    return new Response("<html>Unexpected response</html>", {
      headers: {
        "Content-Type": "text/html",
      },
    });
  });

  await assert.rejects(
    apiGet("/api/sites", {
      decode: (data) => data,
    }),
    (error) => error instanceof ApiError && error.kind === "invalid-response",
  );
});

test("normalizes network failures", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Connection failed");
  });

  await assert.rejects(
    apiGet("/api/sites", {
      decode: (data) => data,
    }),
    (error) =>
      error instanceof ApiError &&
      error.kind === "network" &&
      error.status === null,
  );
});

test("rejects unsafe request paths", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Fetch must not be called.");
  });

  await assert.rejects(
    apiGet("/api/sites/../../events", {
      decode: (data) => data,
    }),
    TypeError,
  );

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("preserves request cancellation", async (t) => {
  const controller = new AbortController();

  t.mock.method(globalThis, "fetch", async () => {
    throw controller.signal.reason;
  });

  controller.abort();

  await assert.rejects(
    apiGet("/api/sites", {
      signal: controller.signal,
      decode: (data) => data,
    }),
    (error) => error.name === "AbortError",
  );
});
