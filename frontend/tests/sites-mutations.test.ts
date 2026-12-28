import assert from "node:assert/strict";
import test from "node:test";

import {
  saveSiteChange,
  type SiteChange,
} from "../src/features/sites/mutations";

import { sitesQueryOptions } from "../src/features/sites/queries";

import { createQueryClient } from "../src/lib/query/query-client";

const site = {
  id: "018f1234-1234-7890-abcd-123456789abc",
  name: "Portfolio",
  domain: "example.com",
  publicTrackingId: "550e8400-e29b-41d4-a716-446655440000",
  isActive: true,
  createdAt: "2026-12-28T10:00:00Z",
};

const cases: {
  change: SiteChange;
  method: string;
  path: string;
  body: unknown;
  status: number;
}[] = [
  {
    change: {
      kind: "create",
      input: {
        name: site.name,
        domain: site.domain,
      },
    },
    method: "POST",
    path: "/api/sites",
    body: {
      name: site.name,
      domain: site.domain,
    },
    status: 201,
  },
  {
    change: {
      kind: "rename",
      siteId: site.id,
      name: "Updated portfolio",
    },
    method: "PATCH",
    path: `/api/sites/${site.id}`,
    body: {
      name: "Updated portfolio",
    },
    status: 200,
  },
  {
    change: {
      kind: "pause",
      siteId: site.id,
    },
    method: "DELETE",
    path: `/api/sites/${site.id}`,
    body: undefined,
    status: 204,
  },
  {
    change: {
      kind: "resume",
      siteId: site.id,
    },
    method: "PATCH",
    path: `/api/sites/${site.id}`,
    body: {
      isActive: true,
    },
    status: 200,
  },
];

for (const entry of cases) {
  test(`${entry.change.kind} invalidates only the current account's website cache`, async (t) => {
    const client = createQueryClient();

    t.after(() => client.clear());

    const own = sitesQueryOptions("user-one");
    const other = sitesQueryOptions("user-two");

    client.setQueryData(own.queryKey, [site]);
    client.setQueryData(other.queryKey, []);

    let requests = 0;

    t.mock.method(
      globalThis,
      "fetch",
      async (input: RequestInfo | URL, options?: RequestInit) => {
        requests++;

        if (input === "/api/auth/csrf") {
          return Response.json({
            token: "test-csrf-token",
          });
        }

        assert.equal(input, entry.path);
        assert.equal(options?.method, entry.method);

        assert.deepEqual(
          options?.body ? JSON.parse(String(options.body)) : undefined,
          entry.body,
        );

        if (entry.status === 204) {
          return new Response(null, {
            status: 204,
          });
        }

        return Response.json(site, {
          status: entry.status,
        });
      },
    );

    await saveSiteChange(client, "user-one", entry.change);

    assert.equal(requests, 2);

    assert.equal(client.getQueryState(own.queryKey)?.isInvalidated, true);

    assert.equal(client.getQueryState(other.queryKey)?.isInvalidated, false);

    assert.deepEqual(client.getQueryData(other.queryKey), []);
  });
}

test("failed website mutations preserve the existing cache", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  const query = sitesQueryOptions("user-one");

  client.setQueryData(query.queryKey, [site]);

  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    if (input === "/api/auth/csrf") {
      return Response.json({
        token: "test-csrf-token",
      });
    }

    return Response.json({ message: "Conflict" }, { status: 409 });
  });

  await assert.rejects(
    saveSiteChange(client, "user-one", {
      kind: "create",
      input: {
        name: site.name,
        domain: site.domain,
      },
    }),
    {
      name: "ApiError",
      status: 409,
    },
  );

  assert.equal(client.getQueryState(query.queryKey)?.isInvalidated, false);

  assert.deepEqual(client.getQueryData(query.queryKey), [site]);
});
