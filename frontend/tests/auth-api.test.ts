import assert from "node:assert/strict";
import test from "node:test";

import {
  confirmEmail,
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  register,
  resendVerification,
  resetPassword,
} from "../src/features/auth/api";

import { ApiError } from "../src/lib/api/client";

const email = "auth-test@example.test";
const password = "development-test-password";
const userId = "018f1234-1234-7890-abcd-123456789abc";
const token = "test-encoded-token";

const credentials = {
  email,
  password,
};

const confirmation = {
  userId,
  token,
};

const reset = {
  userId,
  token,
  newPassword: password,
};

const mutations = [
  {
    name: "registration",
    path: "/api/auth/register",
    body: credentials,
    execute: () => register(credentials),
  },
  {
    name: "login",
    path: "/api/auth/login",
    body: credentials,
    execute: () => login(credentials),
  },
  {
    name: "email confirmation",
    path: "/api/auth/confirm-email",
    body: confirmation,
    execute: () => confirmEmail(confirmation),
  },
  {
    name: "resend verification",
    path: "/api/auth/resend-verification",
    body: { email },
    execute: () => resendVerification(email),
  },
  {
    name: "password recovery",
    path: "/api/auth/forgot-password",
    body: { email },
    execute: () => forgotPassword(email),
  },
  {
    name: "password reset",
    path: "/api/auth/reset-password",
    body: reset,
    execute: () => resetPassword(reset),
  },
  {
    name: "logout",
    path: "/api/auth/logout",
    body: undefined,
    execute: () => logout(),
  },
];

for (const mutation of mutations) {
  test(`uses the correct ${mutation.name} contract`, async (t) => {
    let calls = 0;

    t.mock.method(
      globalThis,
      "fetch",
      async (input: RequestInfo | URL, options?: RequestInit) => {
        calls++;

        if (calls === 1) {
          assert.equal(input, "/api/auth/csrf");
          assert.equal(options?.method, "GET");

          return Response.json({
            token: "test-csrf-token",
          });
        }

        assert.equal(input, mutation.path);
        assert.equal(options?.method, "POST");
        assert.equal(options?.credentials, "same-origin");

        const headers = new Headers(options?.headers);

        assert.equal(headers.get("X-CSRF-TOKEN"), "test-csrf-token");

        assert.equal(options?.body, JSON.stringify(mutation.body));

        if (mutation.body === undefined) {
          assert.equal(headers.has("Content-Type"), false);
        } else {
          assert.equal(headers.get("Content-Type"), "application/json");
        }

        return Response.json({
          message: "Request successful.",
        });
      },
    );

    const result = await mutation.execute();

    assert.deepEqual(result, {
      message: "Request successful.",
    });

    assert.equal(calls, 2);
  });
}

test("returns the authenticated user identity", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, options?: RequestInit) => {
      assert.equal(input, "/api/auth/me");
      assert.equal(options?.method, "GET");

      return Response.json({ id: userId });
    },
  );

  assert.deepEqual(await getCurrentUser(), {
    id: userId,
  });
});

test("represents an anonymous session as null", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 401 }),
  );

  assert.equal(await getCurrentUser(), null);
});

test("does not mistake service failures for anonymous sessions", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 503 }),
  );

  await assert.rejects(
    getCurrentUser(),
    (error: unknown) => error instanceof ApiError && error.status === 503,
  );
});

test("rejects malformed authenticated identities", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ id: "not-a-guid" }),
  );

  await assert.rejects(
    getCurrentUser(),
    (error: unknown) =>
      error instanceof ApiError && error.kind === "invalid-response",
  );
});

test("forwards the current user cancellation signal", async (t) => {
  const controller = new AbortController();

  t.mock.method(
    globalThis,
    "fetch",
    async (_input: RequestInfo | URL, options?: RequestInit) => {
      assert.equal(options?.signal, controller.signal);

      return Response.json({ id: userId });
    },
  );

  await getCurrentUser(controller.signal);
});

test("rejects malformed authentication success responses", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    if (input === "/api/auth/csrf") {
      return Response.json({
        token: "test-csrf-token",
      });
    }

    return Response.json({
      message: "",
    });
  });

  await assert.rejects(
    login(credentials),
    (error: unknown) =>
      error instanceof ApiError && error.kind === "invalid-response",
  );
});
