import assert from "node:assert/strict";
import test from "node:test";

import { ApiError } from "../src/lib/api/errors";

import {
  createQueryClient,
  shouldRetryQuery,
} from "../src/lib/query/query-client";

test("creates isolated query caches", (t) => {
  const first = createQueryClient();
  const second = createQueryClient();

  t.after(() => {
    first.clear();
    second.clear();
  });

  first.setQueryData(["test", "private"], {
    value: 42,
  });

  assert.notEqual(first, second);

  assert.equal(second.getQueryData(["test", "private"]), undefined);
});

test("reuses fresh cached query data", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  let requests = 0;

  const options = {
    queryKey: ["test", "analytics"],
    queryFn: async () => {
      requests++;

      return { pageviews: 100 };
    },
  };

  const first = await client.fetchQuery(options);
  const second = await client.fetchQuery(options);

  assert.deepEqual(first, second);
  assert.equal(requests, 1);
});

test("invalidation allows fresh data to be fetched", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  let requests = 0;

  const options = {
    queryKey: ["test", "websites"],
    queryFn: async () => {
      requests++;

      return { count: requests };
    },
  };

  await client.fetchQuery(options);

  await client.invalidateQueries({
    queryKey: ["test", "websites"],
    refetchType: "none",
  });

  const result = await client.fetchQuery(options);

  assert.equal(requests, 2);
  assert.equal(result.count, 2);
});

test("allows one retry for transient query failures", () => {
  const networkError = new ApiError("Connection failed", "network");

  assert.equal(shouldRetryQuery(0, networkError), true);

  assert.equal(shouldRetryQuery(1, networkError), false);

  for (const status of [502, 503, 504]) {
    const error = new ApiError("Service unavailable", "http", status);

    assert.equal(shouldRetryQuery(0, error), true);
    assert.equal(shouldRetryQuery(1, error), false);
  }
});

test("does not retry permanent or unknown failures", () => {
  for (const status of [400, 401, 403, 404, 409, 429, 500]) {
    const error = new ApiError("Request failed", "http", status);

    assert.equal(shouldRetryQuery(0, error), false);
  }

  assert.equal(
    shouldRetryQuery(0, new ApiError("Invalid data", "invalid-response")),
    false,
  );

  assert.equal(shouldRetryQuery(0, new Error("Unexpected error")), false);
});

test("disables automatic mutation retries and offline pausing", (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  const options = client.getDefaultOptions().mutations;

  assert.ok(options);
  assert.equal(options.retry, false);
  assert.equal(options.networkMode, "always");
});
