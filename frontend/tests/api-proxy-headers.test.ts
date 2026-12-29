import assert from "node:assert/strict";
import { test } from "node:test";

import { getTrustedForwardingHeaders } from "../src/features/auth/trusted-forwarding";

const origin = "https://oryndiq.example.com";

test("development does not forward client-supplied IP headers", () => {
  const headers = new Headers({
    "X-Forwarded-For": "203.0.113.99",
    "X-Forwarded-Proto": "https",
    "X-Oryndiq-Client-IP": "203.0.113.99",
  });

  assert.deepEqual(getTrustedForwardingHeaders(headers, origin, true), {});
});

test("production uses only the trusted ingress client IP", () => {
  const headers = new Headers({
    "X-Oryndiq-Client-IP": "198.51.100.20",
    "X-Forwarded-For": "203.0.113.99",
    "X-Forwarded-Proto": "http",
  });

  assert.deepEqual(getTrustedForwardingHeaders(headers, origin, false), {
    "X-Forwarded-For": "198.51.100.20",
    "X-Forwarded-Proto": "https",
  });
});

test("supports IPv6 client addresses", () => {
  const headers = new Headers({
    "X-Oryndiq-Client-IP": "2001:db8::20",
  });

  assert.equal(
    getTrustedForwardingHeaders(headers, origin, false)["X-Forwarded-For"],
    "2001:db8::20",
  );
});

test("rejects missing or malformed trusted ingress headers", () => {
  const invalidValues = [
    "",
    "unknown",
    "198.51.100.20, 203.0.113.99",
    "198.51.100.20:443",
    "999.999.999.999",
    "fe80::1%eth0",
  ];

  for (const value of invalidValues) {
    assert.throws(() =>
      getTrustedForwardingHeaders(
        new Headers({ "X-Oryndiq-Client-IP": value }),
        origin,
        false,
      ),
    );
  }

  assert.throws(() =>
    getTrustedForwardingHeaders(new Headers(), origin, false),
  );
});

test("production rejects an insecure web origin", () => {
  assert.throws(() =>
    getTrustedForwardingHeaders(
      new Headers({
        "X-Oryndiq-Client-IP": "198.51.100.20",
      }),
      "http://oryndiq.example.com",
      false,
    ),
  );
});
