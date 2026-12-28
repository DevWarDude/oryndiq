import assert from "node:assert/strict";
import test from "node:test";

import {
  isValidDomain,
  validateCreateSite,
  validateSiteName,
} from "../src/features/sites/validation";

test("normalizes valid website registration details", () => {
  const result = validateCreateSite({
    name: " My website ",
    domain: " BLOG.EXAMPLE.COM ",
  });

  assert.equal(result.valid, true);

  assert.deepEqual(result.values, {
    name: "My website",
    domain: "blog.example.com",
  });
});

test("enforces website name boundaries", () => {
  assert.ok(validateSiteName(""));
  assert.ok(validateSiteName("   "));
  assert.ok(validateSiteName("a".repeat(101)));

  assert.equal(validateSiteName("a".repeat(100)), undefined);
});

test("rejects invalid domains and full URLs", () => {
  const invalidDomains = [
    "",
    "localhost",
    "https://example.com",
    "example.com/path",
    "example.com:3000",
    "example.com?query=1",
    "-example.com",
    "example-.com",
    "example..com",
    "example.com.",
    "example_site.com",
    "127.0.0.1",
    "example.123",
    "example .com",
  ];

  for (const domain of invalidDomains) {
    assert.equal(isValidDomain(domain), false, `Expected rejection: ${domain}`);
  }
});

test("accepts valid domain boundaries and subdomains", () => {
  const validDomains = [
    "example.com",
    "www.example.com",
    "my-site.example.com",
    "example.com.ng",
    `${"a".repeat(63)}.com`,
    `${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(61)}`,
  ];

  for (const domain of validDomains) {
    assert.equal(isValidDomain(domain), true, `Expected acceptance: ${domain}`);
  }

  assert.equal(isValidDomain(`${"a".repeat(64)}.com`), false);

  assert.equal(
    isValidDomain(
      `${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(62)}`,
    ),
    false,
  );
});
