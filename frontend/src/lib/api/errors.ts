export type ApiErrorKind = "http" | "network" | "invalid-response";

export type ApiHttpErrorCode =
  | "csrf"
  | "bad-request"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "payload-too-large"
  | "unsupported-media-type"
  | "validation"
  | "rate-limited"
  | "server-error"
  | "request-failed";

type ApiErrorDetails = {
  code?: ApiHttpErrorCode;
  retryAfterSeconds?: number | null;
};

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: ApiHttpErrorCode | null;
  readonly retryAfterSeconds: number | null;

  constructor(
    message: string,
    kind: ApiErrorKind,
    status: number | null = null,
    details: ApiErrorDetails = {},
  ) {
    super(message);

    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = details.code ?? null;
    this.retryAfterSeconds = details.retryAfterSeconds ?? null;
  }
}

function getRetryAfterSeconds(headers: Headers): number | null {
  const value = headers.get("retry-after")?.trim();

  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  const seconds = Number(value);

  return Number.isSafeInteger(seconds) ? seconds : null;
}

async function isCsrfFailure(
  response: Response,
  signal?: AbortSignal,
): Promise<boolean> {
  const contentType =
    response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ??
    "";

  if (contentType !== "application/json" && !contentType.endsWith("+json")) {
    return false;
  }

  try {
    const data: unknown = await response.json();

    signal?.throwIfAborted();

    return (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      data.message === "Invalid or missing CSRF token."
    );
  } catch {
    signal?.throwIfAborted();

    return false;
  }
}

export async function toApiHttpError(
  response: Response,
  url: string,
  method: string,
  signal?: AbortSignal,
): Promise<ApiError> {
  const status = response.status;

  signal?.throwIfAborted();

  const failure = (
    code: ApiHttpErrorCode,
    message: string,
    retryAfterSeconds: number | null = null,
  ) =>
    new ApiError(message, "http", status, {
      code,
      retryAfterSeconds,
    });

  switch (status) {
    case 400:
      if (await isCsrfFailure(response, signal)) {
        return failure(
          "csrf",
          "Your security token is invalid or expired. Please try again.",
        );
      }

      return failure(
        "bad-request",
        "Check the submitted information and try again.",
      );

    case 401:
      if (method === "POST" && url.split("?")[0] === "/api/auth/login") {
        return failure(
          "unauthorized",
          "Invalid credentials or account unavailable.",
        );
      }

      return failure("unauthorized", "Please sign in to continue.");

    case 403:
      return failure(
        "forbidden",
        "You do not have permission to perform this action.",
      );

    case 404:
      return failure("not-found", "The requested resource could not be found.");

    case 409:
      return failure("conflict", "This request conflicts with existing data.");

    case 413:
      return failure("payload-too-large", "The submitted data is too large.");

    case 415:
      return failure(
        "unsupported-media-type",
        "The submitted data format is not supported.",
      );

    case 422:
      return failure(
        "validation",
        "Some of the submitted information is invalid.",
      );

    case 429:
      return failure(
        "rate-limited",
        "Too many requests. Please try again later.",
        getRetryAfterSeconds(response.headers),
      );

    default:
      if (status >= 500) {
        return failure(
          "server-error",
          "Oryndiq is temporarily unable to complete this request.",
        );
      }

      return failure("request-failed", "The request could not be completed.");
  }
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}
