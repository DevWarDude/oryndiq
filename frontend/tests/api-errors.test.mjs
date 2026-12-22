import assert from "node:assert/strict";
import test from "node:test";

import {
  ApiError,
  apiGet,
  apiMutate,
  getApiErrorMessage,
} from "../src/lib/api/client.ts";

const decode = (data) => data;

test("recognizes backend CSRF validation failures", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url === "/api/auth/csrf") {
      return Response.json({ token: "test-csrf-token" });
    }

    return Response.json(
      { message: "Invalid or missing CSRF token." },
      { status: 400 },
    );
  });

  await assert.rejects(
    apiMutate("/api/auth/logout", {
      method: "POST",
      decode,
    }),
    {
      name: "ApiError",
      kind: "http",
      status: 400,
      code: "csrf",
    },
  );
});

test("does not expose arbitrary backend validation messages", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { message: "Internal implementation detail" },
      { status: 400 },
    ),
  );

  await assert.rejects(apiGet("/api/sites", { decode }), {
    name: "ApiError",
    code: "bad-request",
    message: "Check the submitted information and try again.",
  });
});

test("preserves generic login failure messages", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url === "/api/auth/csrf") {
      return Response.json({ token: "test-csrf-token" });
    }

    return Response.json(
      { message: "Account-specific detail" },
      { status: 401 },
    );
  });

  await assert.rejects(
    apiMutate("/api/auth/login", {
      method: "POST",
      body: {
        email: "test@example.invalid",
        password: "test-password-placeholder",
      },
      decode,
    }),
    {
      name: "ApiError",
      code: "unauthorized",
      message: "Invalid credentials or account unavailable.",
    },
  );
});

test("handles unauthorized protected requests", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 401 }),
  );

  await assert.rejects(apiGet("/api/auth/me", { decode }), {
    name: "ApiError",
    code: "unauthorized",
    status: 401,
    message: "Please sign in to continue.",
  });
});

test("preserves valid rate-limit retry information", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(null, {
        status: 429,
        headers: { "Retry-After": "45" },
      }),
  );

  await assert.rejects(apiGet("/api/auth/csrf", { decode }), {
    name: "ApiError",
    code: "rate-limited",
    status: 429,
    retryAfterSeconds: 45,
  });

  assert.equal(fetchMock.mock.callCount(), 1);
});

test("ignores invalid Retry-After values", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(null, {
        status: 429,
        headers: { "Retry-After": "-10" },
      }),
  );

  await assert.rejects(apiGet("/api/auth/csrf", { decode }), {
    name: "ApiError",
    code: "rate-limited",
    retryAfterSeconds: null,
  });
});

test("does not expose internal server errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ message: "Internal database failure" }, { status: 500 }),
  );

  await assert.rejects(apiGet("/api/sites", { decode }), {
    name: "ApiError",
    code: "server-error",
    status: 500,
    message: "Oryndiq is temporarily unable to complete this request.",
  });
});

test("handles malformed validation error responses safely", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("{invalid-json", {
        status: 400,
        headers: {
          "Content-Type": "application/json",
        },
      }),
  );

  await assert.rejects(apiGet("/api/sites", { decode }), {
    name: "ApiError",
    code: "bad-request",
    status: 400,
  });
});

test("returns safe messages for unexpected errors", () => {
  assert.equal(
    getApiErrorMessage(new Error("Sensitive internal detail")),
    "Something went wrong. Please try again.",
  );

  assert.equal(
    getApiErrorMessage(
      new ApiError("Unable to connect to Oryndiq.", "network"),
    ),
    "Unable to connect to Oryndiq.",
  );
});
