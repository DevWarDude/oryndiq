import assert from "node:assert/strict";
import test from "node:test";

import { validateAuthForm } from "../src/features/auth/validation";

function form(values: Record<string, string>): FormData {
  const data = new FormData();

  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }

  return data;
}

const email = "test@example.test";
const password = "development-test-password";
const userId = "018f1234-1234-7890-abcd-123456789abc";
const token = "valid-encoded_token";

test("accepts login credentials without imposing registration password rules", () => {
  const result = validateAuthForm(
    "login",
    form({
      email: ` ${email} `,
      password: "existing",
    }),
  );

  assert.equal(result.valid, true);
  assert.equal(result.values.email, email);
});

test("rejects invalid email and empty login password", () => {
  const result = validateAuthForm(
    "login",
    form({
      email: "invalid",
      password: "   ",
    }),
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.email);
  assert.ok(result.errors.password);
});

test("rejects short and mismatched registration passwords", () => {
  const result = validateAuthForm(
    "register",
    form({
      email,
      password: "short",
      confirmPassword: "different",
    }),
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.password);
  assert.ok(result.errors.confirmPassword);
});

test("accepts valid registration details", () => {
  const result = validateAuthForm(
    "register",
    form({
      email,
      password,
      confirmPassword: password,
    }),
  );

  assert.equal(result.valid, true);
});

test("rejects malformed verification details", () => {
  const result = validateAuthForm(
    "verify-email",
    form({
      userId: "not-a-guid",
      token: "invalid token!",
    }),
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.userId);
  assert.ok(result.errors.token);
});

test("accepts valid verification details", () => {
  const result = validateAuthForm("verify-email", form({ userId, token }));

  assert.equal(result.valid, true);
});

test("rejects invalid password reset details", () => {
  const result = validateAuthForm(
    "reset-password",
    form({
      userId,
      token,
      newPassword: "short",
      confirmPassword: "different",
    }),
  );

  assert.equal(result.valid, false);
  assert.ok(result.errors.newPassword);
  assert.ok(result.errors.confirmPassword);
});

test("accepts valid password reset details", () => {
  const result = validateAuthForm(
    "reset-password",
    form({
      userId,
      token,
      newPassword: password,
      confirmPassword: password,
    }),
  );

  assert.equal(result.valid, true);
});

test("validates email-only authentication requests", () => {
  for (const mode of ["forgot-password", "resend-verification"] as const) {
    assert.equal(validateAuthForm(mode, form({ email })).valid, true);

    assert.equal(
      validateAuthForm(mode, form({ email: "invalid" })).valid,
      false,
    );
  }
});
