export type ApiPath =
  `/api/auth/${string}` | "/api/sites" | `/api/sites/${string}`;

export type ApiQuery = Record<string, string | number | boolean | undefined>;

export type ApiErrorKind = "http" | "network" | "invalid-response";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;

  constructor(
    message: string,
    kind: ApiErrorKind,
    status: number | null = null,
  ) {
    super(message);

    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

type ApiRequestOptions<T> = {
  query?: ApiQuery;
  signal?: AbortSignal;
  decode: (data: unknown) => T;
};

type MutationOptions = {
  method: "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: ApiQuery;
  signal?: AbortSignal;
};

type JsonMutationOptions<T> = MutationOptions & {
  response?: "json";
  decode: (data: unknown) => T;
};

type EmptyMutationOptions = MutationOptions & {
  response: "empty";
};

function buildRequestUrl(path: ApiPath, query?: ApiQuery): string {
  const allowedPath = /^\/api\/(?:auth|sites)(?:\/[a-zA-Z0-9-]+)*$/;

  if (!allowedPath.test(path)) {
    throw new TypeError("Invalid API path.");
  }

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }

  const search = params.toString();

  return search ? `${path}?${search}` : path;
}

async function sendRequest(
  url: string,
  method: "GET" | MutationOptions["method"],
  signal?: AbortSignal,
  body?: string,
  csrfToken?: string,
): Promise<Response> {
  const headers = new Headers({
    Accept: "application/json",
  });

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (csrfToken !== undefined) {
    headers.set("X-CSRF-TOKEN", csrfToken);
  }

  signal?.throwIfAborted();

  let response: Response;

  try {
    response = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      headers,
      body,
      signal,
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw new ApiError("Unable to connect to Oryndiq.", "network");
  }

  if (!response.ok) {
    throw new ApiError(
      "The API request was unsuccessful.",
      "http",
      response.status,
    );
  }

  return response;
}

async function decodeJson<T>(
  response: Response,
  decode: (data: unknown) => T,
  signal?: AbortSignal,
): Promise<T> {
  const contentType =
    response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ??
    "";

  if (contentType !== "application/json" && !contentType.endsWith("+json")) {
    throw new ApiError(
      "The API returned an unexpected response.",
      "invalid-response",
      response.status,
    );
  }

  try {
    const data: unknown = await response.json();

    signal?.throwIfAborted();

    return decode(data);
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw new ApiError(
      "The API response could not be validated.",
      "invalid-response",
      response.status,
    );
  }
}

async function decodeEmpty(
  response: Response,
  signal?: AbortSignal,
): Promise<void> {
  try {
    const body = await response.text();

    signal?.throwIfAborted();

    if (body.length !== 0) {
      throw new Error("Expected an empty response.");
    }
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw new ApiError(
      "The API returned an unexpected response.",
      "invalid-response",
      response.status,
    );
  }
}

export async function apiGet<T>(
  path: ApiPath,
  options: ApiRequestOptions<T>,
): Promise<T> {
  const url = buildRequestUrl(path, options.query);

  const response = await sendRequest(url, "GET", options.signal);

  return decodeJson(response, options.decode, options.signal);
}

function decodeCsrfToken(data: unknown): string {
  if (
    typeof data !== "object" ||
    data === null ||
    !("token" in data) ||
    typeof data.token !== "string" ||
    !/^[!-~]+$/.test(data.token)
  ) {
    throw new Error("Invalid CSRF response.");
  }

  return data.token;
}

/**
 * Fetch a fresh antiforgery token before a mutation.
 *
 * Tokens are never persisted in browser storage.
 * Failed mutations are never retried automatically.
 */
export function apiMutate<T>(
  path: ApiPath,
  options: JsonMutationOptions<T>,
): Promise<T>;

export function apiMutate(
  path: ApiPath,
  options: EmptyMutationOptions,
): Promise<void>;

export async function apiMutate<T>(
  path: ApiPath,
  options: JsonMutationOptions<T> | EmptyMutationOptions,
): Promise<T | void> {
  const url = buildRequestUrl(path, options.query);

  if (!["POST", "PATCH", "DELETE"].includes(options.method)) {
    throw new TypeError("Invalid mutation method.");
  }

  const body =
    options.body === undefined ? undefined : JSON.stringify(options.body);

  if (options.body !== undefined && body === undefined) {
    throw new TypeError("Invalid JSON request body.");
  }

  options.signal?.throwIfAborted();

  const csrfToken = await apiGet("/api/auth/csrf", {
    signal: options.signal,
    decode: decodeCsrfToken,
  });

  const response = await sendRequest(
    url,
    options.method,
    options.signal,
    body,
    csrfToken,
  );

  if (options.response === "empty") {
    return decodeEmpty(response, options.signal);
  }

  return decodeJson(response, options.decode, options.signal);
}
