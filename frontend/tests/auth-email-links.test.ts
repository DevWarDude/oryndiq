import assert from "node:assert/strict";
import { test } from "node:test";

import { parseEmailLinkFragment } from "../src/features/auth/email-link";

const userId = "12345678-1234-4234-8234-123456789abc";
const token = "example_verification-token";

test("reads a valid email link", () => {
  assert.deepEqual(parseEmailLinkFragment(`#userId=${userId}&token=${token}`), {
    kind: "ready",
    credentials: { userId, token },
  });
});

test("recognizes a missing fragment", () => {
  assert.deepEqual(parseEmailLinkFragment(""), { kind: "missing" });
});

test("accepts a token at the maximum supported length", () => {
  const maximumToken = "a".repeat(4096);

  assert.deepEqual(
    parseEmailLinkFragment(`#userId=${userId}&token=${maximumToken}`),
    {
      kind: "ready",
      credentials: { userId, token: maximumToken },
    },
  );
});

test("rejects malformed or ambiguous email links", () => {
  const invalidFragments = [
    "#",
    `#userId=${userId}`,
    `#token=${token}`,
    `#userId=invalid&token=${token}`,
    `#userId=00000000-0000-0000-0000-000000000000&token=${token}`,
    `#userId=${userId}&token=`,
    `#userId=${userId}&token=invalid%20token`,
    `#userId=${userId}&token=invalid%0A`,
    `#userId=${userId}&token=invalid%2Ftoken`,
    `#userId=${userId}&token=${"a".repeat(4097)}`,
    `#userId=${userId}&token=${token}&token=duplicate`,
    `#userId=${userId}&userId=${userId}&token=${token}`,
    `#userId=${userId}&token=${token}&redirect=other`,
    `?userId=${userId}&token=${token}`,
    `#${"a".repeat(8193)}`,
  ];

  for (const fragment of invalidFragments) {
    assert.deepEqual(parseEmailLinkFragment(fragment), { kind: "invalid" });
  }
});
