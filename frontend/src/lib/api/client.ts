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

/**
 * Browser-side API transport.
 *
 * Authentication remains the responsibility of ASP.NET Core.
 * Responses must pass a supplied runtime decoder.
 */
export async function apiGet<T>(
  path: ApiPath,
  options: ApiRequestOptions<T>,
): Promise<T> {
  const url = buildRequestUrl(path, options.query);

  let response: Response;

  try {
    response = await fetch(url, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      headers: {
        Accept: "application/json",
      },
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) {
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

    return options.decode(data);
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }

    throw new ApiError(
      "The API response could not be validated.",
      "invalid-response",
      response.status,
    );
  }
}
