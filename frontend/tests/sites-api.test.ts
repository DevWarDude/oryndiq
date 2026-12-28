import assert from "node:assert/strict";
import test from "node:test";

import { ApiError } from "../src/lib/api/client";

import {
  createSite,
  deactivateSite,
  getSite,
  getSites,
  updateSite,
  type Site,
} from "../src/features/sites/api";

const site: Site = {
  id: "018f1234-1234-7890-abcd-123456789abc",
  name: "My website",
  domain: "example.com",
  publicTrackingId: "550e8400-e29b-41d4-a716-446655440000",
  isActive: true,
  createdAt: "2026-12-28T10:00:00+00:00",
};

test("retrieves the website list with cancellation support", async (t) => {
  const controller = new AbortController();

  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, options?: RequestInit) => {
      assert.equal(input, "/api/sites");
      assert.equal(options?.method, "GET");
      assert.equal(options?.signal, controller.signal);

      return Response.json([site]);
    },
  );

  assert.deepEqual(await getSites(controller.signal), [site]);
});

test("retrieves an individual website", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    assert.equal(input, `/api/sites/${site.id}`);

    return Response.json(site);
  });

  assert.deepEqual(await getSite(site.id), site);
});

const mutations = [
  {
    name: "creates a normalized website",
    path: "/api/sites",
    method: "POST",
    body: {
      name: site.name,
      domain: site.domain,
    },
    status: 201,
    result: site,
    execute: () =>
      createSite({
        name: ` ${site.name} `,
        domain: " EXAMPLE.COM ",
      }),
  },
  {
    name: "renames a website",
    path: `/api/sites/${site.id}`,
    method: "PATCH",
    body: { name: "Renamed website" },
    status: 200,
    result: {
      ...site,
      name: "Renamed website",
    },
    execute: () =>
      updateSite(site.id, {
        name: " Renamed website ",
      }),
  },
  {
    name: "preserves false when updating website status",
    path: `/api/sites/${site.id}`,
    method: "PATCH",
    body: { isActive: false },
    status: 200,
    result: {
      ...site,
      isActive: false,
    },
    execute: () =>
      updateSite(site.id, {
        isActive: false,
      }),
  },
  {
    name: "deactivates a website using DELETE",
    path: `/api/sites/${site.id}`,
    method: "DELETE",
    body: undefined,
    status: 204,
    result: undefined,
    execute: () => deactivateSite(site.id),
  },
];

for (const mutation of mutations) {
  test(mutation.name, async (t) => {
    let requests = 0;

    t.mock.method(
      globalThis,
      "fetch",
      async (input: RequestInfo | URL, options?: RequestInit) => {
        requests++;

        if (requests === 1) {
          assert.equal(input, "/api/auth/csrf");
          assert.equal(options?.method, "GET");

          return Response.json({
            token: "test-csrf-token",
          });
        }

        assert.equal(input, mutation.path);
        assert.equal(options?.method, mutation.method);

        const headers = new Headers(options?.headers);

        assert.equal(headers.get("X-CSRF-TOKEN"), "test-csrf-token");

        assert.deepEqual(
          options?.body ? JSON.parse(String(options.body)) : undefined,
          mutation.body,
        );

        if (mutation.status === 204) {
          return new Response(null, {
            status: 204,
          });
        }

        return Response.json(mutation.result, {
          status: mutation.status,
        });
      },
    );

    assert.deepEqual(await mutation.execute(), mutation.result);

    assert.equal(requests, 2);
  });
}

test("rejects a malformed website list", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ websites: [] }),
  );

  await assert.rejects(getSites(), {
    name: "ApiError",
    kind: "invalid-response",
  });
});

test("rejects malformed website records", async (t) => {
  const invalidRecords = [
    { ...site, id: "invalid" },
    { ...site, name: "" },
    { ...site, publicTrackingId: "invalid" },
    { ...site, isActive: "true" },
    { ...site, createdAt: "invalid-date" },
  ];

  let index = 0;

  t.mock.method(globalThis, "fetch", async () =>
    Response.json(invalidRecords[index++]),
  );

  for (const record of invalidRecords) {
    await assert.rejects(
      getSite(site.id),
      {
        name: "ApiError",
        kind: "invalid-response",
      },
      `Malformed record: ${JSON.stringify(record)}`,
    );
  }
});

test("rejects invalid website identifiers before sending requests", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Fetch must not execute.");
  });

  await assert.rejects(getSite("../other-resource"), TypeError);

  await assert.rejects(
    updateSite("invalid", {
      name: "Example",
    }),
    TypeError,
  );

  await assert.rejects(deactivateSite("invalid"), TypeError);

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("preserves duplicate website conflict errors", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    if (input === "/api/auth/csrf") {
      return Response.json({
        token: "test-csrf-token",
      });
    }

    return Response.json(
      {
        message: "Duplicate website.",
      },
      {
        status: 409,
      },
    );
  });

  await assert.rejects(
    createSite({
      name: site.name,
      domain: site.domain,
    }),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === "conflict",
  );
});
