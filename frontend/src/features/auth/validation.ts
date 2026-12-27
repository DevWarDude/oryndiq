export type AuthMode =
  | "login"
  | "register"
  | "verify-email"
  | "resend-verification"
  | "forgot-password"
  | "reset-password";

export type AuthFieldName =
  "email" | "password" | "confirmPassword" | "userId" | "token" | "newPassword";

export type AuthFieldErrors = Partial<Record<AuthFieldName, string>>;

const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

const TOKEN_PATTERN = /^[A-Za-z0-9_-]+$/;

function readField(data: FormData, name: string): string {
  const value = data.get(name);

  return typeof value === "string" ? value : "";
}

export function validateAuthForm(mode: AuthMode, data: FormData) {
  const values = {
    email: readField(data, "email").trim(),
    password: readField(data, "password"),
    confirmPassword: readField(data, "confirmPassword"),
    userId: readField(data, "userId").trim(),
    token: readField(data, "token").trim(),
    newPassword: readField(data, "newPassword"),
  };

  const errors: AuthFieldErrors = {};

  const needsEmail = [
    "login",
    "register",
    "forgot-password",
    "resend-verification",
  ].includes(mode);

  if (
    needsEmail &&
    (!EMAIL_PATTERN.test(values.email) || values.email.length > 256)
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (mode === "login") {
    if (!values.password.trim() || values.password.length > 128) {
      errors.password = "Enter your password.";
    }
  }

  if (mode === "register" || mode === "reset-password") {
    const field = mode === "register" ? "password" : "newPassword";

    const password = values[field];

    if (!password.trim() || password.length < 15 || password.length > 128) {
      errors[field] = "Password must contain 15-128 characters.";
    }

    if (!values.confirmPassword || values.confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }
  }

  if (mode === "verify-email" || mode === "reset-password") {
    if (
      !GUID_PATTERN.test(values.userId) ||
      values.userId === "00000000-0000-0000-0000-000000000000"
    ) {
      errors.userId = "Enter the user ID from your email.";
    }

    if (!TOKEN_PATTERN.test(values.token) || values.token.length > 4096) {
      errors.token = "Enter a valid token from your email.";
    }
  }

  return {
    values,
    errors,
    valid: Object.keys(errors).length === 0,
  };
}
