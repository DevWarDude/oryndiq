import assert from "node:assert/strict";
import test from "node:test";

import type { Site } from "../src/features/sites/api";

import {
  selectionStorageKey,
  resolveSelectedSite,
  readSelectedSiteId,
  persistSelectedSiteId,
} from "../src/features/sites/selection";

const first: Site = {
  id: "018f1234-1234-7890-abcd-123456789abc",
  name: "Portfolio",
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

function createStorage() {
  const data = new Map<string, string>();

  return {
    getItem: (key: string) => data.get(key) ?? null,

    setItem: (key: string, value: string) => {
      data.set(key, value);
    },

    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

test("resolves a selected website from the current website list", () => {
  assert.deepEqual(resolveSelectedSite([first, second], first.id), first);
});

test("rejects unknown or missing website selections", () => {
  assert.equal(resolveSelectedSite([first], second.id), null);

  assert.equal(resolveSelectedSite([first], null), null);

  assert.equal(resolveSelectedSite([], first.id), null);
});

test("allows inactive websites to be selected for historical analytics", () => {
  assert.deepEqual(resolveSelectedSite([first, second], second.id), second);
});

test("isolates persisted website selections by account", () => {
  const storage = createStorage();

  assert.notEqual(
    selectionStorageKey("user-one"),
    selectionStorageKey("user-two"),
  );

  persistSelectedSiteId(storage, "user-one", first.id);

  persistSelectedSiteId(storage, "user-two", second.id);

  assert.equal(readSelectedSiteId(storage, "user-one"), first.id);

  assert.equal(readSelectedSiteId(storage, "user-two"), second.id);
});

test("clears only the current account's selection", () => {
  const storage = createStorage();

  persistSelectedSiteId(storage, "user-one", first.id);

  persistSelectedSiteId(storage, "user-two", second.id);

  persistSelectedSiteId(storage, "user-one", null);

  assert.equal(readSelectedSiteId(storage, "user-one"), null);

  assert.equal(readSelectedSiteId(storage, "user-two"), second.id);
});

test("handles unavailable browser storage without crashing", () => {
  const unavailable = () => {
    throw new Error("Storage unavailable");
  };

  const storage = {
    getItem: unavailable,
    setItem: unavailable,
    removeItem: unavailable,
  };

  assert.equal(readSelectedSiteId(storage, "user-one"), null);

  assert.doesNotThrow(() =>
    persistSelectedSiteId(storage, "user-one", first.id),
  );

  assert.doesNotThrow(() => persistSelectedSiteId(storage, "user-one", null));
});
