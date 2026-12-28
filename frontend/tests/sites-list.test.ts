import assert from "node:assert/strict";
import test from "node:test";

import type { Site } from "../src/features/sites/api";

import { filterSites, getSiteCounts } from "../src/features/sites/site-list";

import { sitesQueryOptions } from "../src/features/sites/queries";

import { createQueryClient } from "../src/lib/query/query-client";

const first: Site = {
  id: "018f1234-1234-7890-abcd-123456789abc",
  name: "Personal portfolio",
  domain: "portfolio.example.com",
  publicTrackingId: "550e8400-e29b-41d4-a716-446655440000",
  isActive: true,
  createdAt: "2026-12-28T10:00:00Z",
};

const second: Site = {
  ...first,
  id: "018f1234-1234-7890-abcd-123456789abd",
  name: "Developer blog",
  domain: "blog.example.com",
  publicTrackingId: "550e8400-e29b-41d4-a716-446655440001",
  isActive: false,
};

const sites = [first, second];

test("calculates website status counts", () => {
  assert.deepEqual(getSiteCounts(sites), {
    total: 2,
    active: 1,
    inactive: 1,
  });

  assert.deepEqual(getSiteCounts([]), {
    total: 0,
    active: 0,
    inactive: 0,
  });
});

test("searches names and domains case-insensitively", () => {
  assert.deepEqual(filterSites(sites, " PORTFOLIO ", "all"), [first]);

  assert.deepEqual(filterSites(sites, "BLOG.EXAMPLE", "all"), [second]);
});

test("filters websites by active status", () => {
  assert.deepEqual(filterSites(sites, "", "active"), [first]);

  assert.deepEqual(filterSites(sites, "", "inactive"), [second]);

  assert.deepEqual(filterSites(sites, "", "all"), sites);
});

test("combines search and status filters", () => {
  assert.deepEqual(filterSites(sites, "portfolio", "inactive"), []);

  assert.deepEqual(filterSites(sites, "blog", "inactive"), [second]);

  assert.deepEqual(filterSites(sites, "unknown", "all"), []);

  assert.deepEqual(sites, [first, second]);
});

test("website queries use separate account-scoped caches", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  const firstAccount = sitesQueryOptions("user-one");
  const secondAccount = sitesQueryOptions("user-two");

  assert.deepEqual(firstAccount.queryKey, ["private", "user-one", "websites"]);

  assert.notDeepEqual(firstAccount.queryKey, secondAccount.queryKey);

  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    assert.equal(input, "/api/sites");

    return Response.json([first]);
  });

  assert.deepEqual(await client.fetchQuery(firstAccount), [first]);

  assert.equal(client.getQueryData(secondAccount.queryKey), undefined);
});
