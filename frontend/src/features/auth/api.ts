import { ApiError, apiGet, apiMutate } from "../../lib/api/client";

export type Credentials = {
  email: string;
  password: string;
};

export type ConfirmEmailRequest = {
  userId: string;
  token: string;
};

export type ResetPasswordRequest = {
  userId: string;
  token: string;
  newPassword: string;
};

export type AuthMessage = {
  message: string;
};

export type CurrentUser = {
  id: string;
};

const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function decodeAuthMessage(data: unknown): AuthMessage {
  if (
    typeof data !== "object" ||
    data === null ||
    !("message" in data) ||
    typeof data.message !== "string" ||
    data.message.trim().length === 0
  ) {
    throw new Error("Invalid authentication response.");
  }

  return {
    message: data.message,
  };
}

function decodeCurrentUser(data: unknown): CurrentUser {
  if (
    typeof data !== "object" ||
    data === null ||
    !("id" in data) ||
    typeof data.id !== "string" ||
    !GUID_PATTERN.test(data.id) ||
    data.id === "00000000-0000-0000-0000-000000000000"
  ) {
    throw new Error("Invalid authenticated user response.");
  }

  return {
    id: data.id,
  };
}

export function register({
  email,
  password,
}: Credentials): Promise<AuthMessage> {
  return apiMutate("/api/auth/register", {
    method: "POST",
    body: {
      email,
      password,
    },
    decode: decodeAuthMessage,
  });
}

export function login({ email, password }: Credentials): Promise<AuthMessage> {
  return apiMutate("/api/auth/login", {
    method: "POST",
    body: {
      email,
      password,
    },
    decode: decodeAuthMessage,
  });
}

export function confirmEmail({
  userId,
  token,
}: ConfirmEmailRequest): Promise<AuthMessage> {
  return apiMutate("/api/auth/confirm-email", {
    method: "POST",
    body: {
      userId,
      token,
    },
    decode: decodeAuthMessage,
  });
}

export function resendVerification(email: string): Promise<AuthMessage> {
  return apiMutate("/api/auth/resend-verification", {
    method: "POST",
    body: { email },
    decode: decodeAuthMessage,
  });
}

export function forgotPassword(email: string): Promise<AuthMessage> {
  return apiMutate("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
    decode: decodeAuthMessage,
  });
}

export function resetPassword({
  userId,
  token,
  newPassword,
}: ResetPasswordRequest): Promise<AuthMessage> {
  return apiMutate("/api/auth/reset-password", {
    method: "POST",
    body: {
      userId,
      token,
      newPassword,
    },
    decode: decodeAuthMessage,
  });
}

export function logout(): Promise<AuthMessage> {
  return apiMutate("/api/auth/logout", {
    method: "POST",
    decode: decodeAuthMessage,
  });
}

export async function getCurrentUser(
  signal?: AbortSignal,
): Promise<CurrentUser | null> {
  try {
    return await apiGet("/api/auth/me", {
      signal,
      decode: decodeCurrentUser,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.kind === "http" &&
      error.status === 401
    ) {
      return null;
    }

    throw error;
  }
}
