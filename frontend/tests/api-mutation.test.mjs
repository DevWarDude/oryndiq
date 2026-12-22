import assert from "node:assert/strict";
import test from "node:test";

import { ApiError, apiMutate } from "../src/lib/api/client.ts";

function csrfResponse(token = "csrf-test-token") {
  return Response.json({ token });
}

function decodeMessage(data) {
  if (
    typeof data !== "object" ||
    data === null ||
    typeof data.message !== "string"
  ) {
    throw new Error("Invalid response.");
  }

  return data;
}

test("fetches a CSRF token and includes it in a JSON mutation", async (t) => {
  const requests = [];

  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({ url, options });

    if (url === "/api/auth/csrf") {
      return csrfResponse();
    }

    return Response.json({
      message: "Successful",
    });
  });

  const result = await apiMutate("/api/auth/login", {
    method: "POST",
    body: {
      email: "test@example.invalid",
      password: "test-password-placeholder",
    },
    decode: decodeMessage,
  });

  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, "/api/auth/csrf");
  assert.equal(requests[0].options.method, "GET");

  const mutation = requests[1];
  const headers = new Headers(mutation.options.headers);

  assert.equal(mutation.url, "/api/auth/login");
  assert.equal(mutation.options.method, "POST");
  assert.equal(mutation.options.credentials, "same-origin");
  assert.equal(mutation.options.cache, "no-store");
  assert.equal(mutation.options.redirect, "error");

  assert.equal(headers.get("X-CSRF-TOKEN"), "csrf-test-token");

  assert.equal(headers.get("Content-Type"), "application/json");

  assert.deepEqual(JSON.parse(mutation.options.body), {
    email: "test@example.invalid",
    password: "test-password-placeholder",
  });

  assert.deepEqual(result, {
    message: "Successful",
  });
});

test("obtains a fresh token for every mutation", async (t) => {
  let tokenRequests = 0;
  const submittedTokens = [];

  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "/api/auth/csrf") {
      tokenRequests++;

      return csrfResponse(`token-${tokenRequests}`);
    }

    submittedTokens.push(new Headers(options.headers).get("X-CSRF-TOKEN"));

    return new Response(null, { status: 204 });
  });

  await apiMutate("/api/auth/logout", {
    method: "POST",
    response: "empty",
  });

  await apiMutate("/api/auth/logout", {
    method: "POST",
    response: "empty",
  });

  assert.equal(tokenRequests, 2);

  assert.deepEqual(submittedTokens, ["token-1", "token-2"]);
});

test("supports bodyless mutations and empty responses", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "/api/auth/csrf") {
      return csrfResponse();
    }

    const headers = new Headers(options.headers);

    assert.equal(options.body, undefined);
    assert.equal(headers.has("Content-Type"), false);
    assert.equal(headers.has("X-CSRF-TOKEN"), true);

    return new Response(null, { status: 204 });
  });

  const result = await apiMutate("/api/auth/logout", {
    method: "POST",
    response: "empty",
  });

  assert.equal(result, undefined);
});

test("does not submit a mutation with an invalid CSRF token", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ token: "" }),
  );

  await assert.rejects(
    apiMutate("/api/auth/logout", {
      method: "POST",
      response: "empty",
    }),
    (error) => error instanceof ApiError && error.kind === "invalid-response",
  );

  assert.equal(fetchMock.mock.callCount(), 1);
});

test("preserves CSRF endpoint HTTP failures", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 429 }),
  );

  await assert.rejects(
    apiMutate("/api/auth/logout", {
      method: "POST",
      response: "empty",
    }),
    (error) =>
      error instanceof ApiError &&
      error.kind === "http" &&
      error.status === 429,
  );

  assert.equal(fetchMock.mock.callCount(), 1);
});

test("does not automatically retry failed mutations", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async (url) => {
    if (url === "/api/auth/csrf") {
      return csrfResponse();
    }

    return new Response(null, { status: 403 });
  });

  await assert.rejects(
    apiMutate("/api/auth/logout", {
      method: "POST",
      response: "empty",
    }),
    (error) => error instanceof ApiError && error.status === 403,
  );

  assert.equal(fetchMock.mock.callCount(), 2);
});

test("does not submit a mutation after cancellation", async (t) => {
  const controller = new AbortController();

  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    controller.abort();

    return csrfResponse();
  });

  await assert.rejects(
    apiMutate("/api/auth/logout", {
      method: "POST",
      response: "empty",
      signal: controller.signal,
    }),
    (error) => error.name === "AbortError",
  );

  assert.equal(fetchMock.mock.callCount(), 1);
});

test("rejects unsafe mutation paths before requesting a token", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Fetch must not be called.");
  });

  await assert.rejects(
    apiMutate("/api/sites/../../events", {
      method: "POST",
      response: "empty",
    }),
    TypeError,
  );

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("rejects unexpected content when an empty response is required", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url === "/api/auth/csrf") {
      return csrfResponse();
    }

    return Response.json({
      unexpected: true,
    });
  });

  await assert.rejects(
    apiMutate("/api/auth/logout", {
      method: "POST",
      response: "empty",
    }),
    (error) => error instanceof ApiError && error.kind === "invalid-response",
  );
});
