import assert from "node:assert/strict";
import test from "node:test";

import { createQueryClient } from "../src/lib/query/query-client";

import {
  SESSION_QUERY_KEY,
  privateQueryKey,
  discardPrivateQueries,
  verifySession,
} from "../src/features/auth/session";

const firstUser = "018f1234-1234-7890-abcd-123456789abc";

const secondUser = "018f1234-1234-7890-abcd-123456789abd";

test("isolates cached queries by user identity", (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  client.setQueryData(privateQueryKey(firstUser, "websites"), [
    "first-user-website",
  ]);

  assert.equal(
    client.getQueryData(privateQueryKey(secondUser, "websites")),
    undefined,
  );
});

test("removes previous account data without removing current account data", (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  client.setQueryData(privateQueryKey(firstUser, "websites"), ["first"]);

  client.setQueryData(privateQueryKey(secondUser, "websites"), ["second"]);

  client.setQueryData(SESSION_QUERY_KEY, { id: secondUser });

  discardPrivateQueries(client, secondUser);

  assert.equal(
    client.getQueryData(privateQueryKey(firstUser, "websites")),
    undefined,
  );

  assert.deepEqual(
    client.getQueryData(privateQueryKey(secondUser, "websites")),
    ["second"],
  );

  assert.deepEqual(client.getQueryData(SESSION_QUERY_KEY), { id: secondUser });
});

test("verified session removes another user's cached data", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  client.setQueryData(privateQueryKey(firstUser, "analytics"), {
    pageviews: 100,
  });

  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ id: secondUser }),
  );

  assert.deepEqual(await verifySession(client), { id: secondUser });

  assert.equal(
    client.getQueryData(privateQueryKey(firstUser, "analytics")),
    undefined,
  );
});

test("anonymous session clears private cached data", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  client.setQueryData(privateQueryKey(firstUser, "websites"), [
    "private-website",
  ]);

  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 401 }),
  );

  assert.equal(await verifySession(client), null);

  assert.equal(
    client.getQueryData(privateQueryKey(firstUser, "websites")),
    undefined,
  );
});

test("backend failures clear private data without reporting a logout", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  client.setQueryData(privateQueryKey(firstUser, "websites"), [
    "private-website",
  ]);

  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 503 }),
  );

  await assert.rejects(verifySession(client), {
    name: "ApiError",
    status: 503,
  });

  assert.equal(
    client.getQueryData(privateQueryKey(firstUser, "websites")),
    undefined,
  );
});

test("cancelled session checks do not discard current private data", async (t) => {
  const client = createQueryClient();

  t.after(() => client.clear());

  const key = privateQueryKey(firstUser, "websites");

  client.setQueryData(key, ["private-website"]);

  const controller = new AbortController();

  controller.abort();

  await assert.rejects(verifySession(client, controller.signal), {
    name: "AbortError",
  });

  assert.deepEqual(client.getQueryData(key), ["private-website"]);
});
