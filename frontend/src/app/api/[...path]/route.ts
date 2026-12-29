import { connection } from "next/server";
import { getTrustedForwardingHeaders } from "@/features/auth/trusted-forwarding";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

const MAX_BODY_BYTES = 64 * 1024;
const REQUEST_TIMEOUT_MS = 15_000;

const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AUTH_POST_ENDPOINTS = new Set([
  "register",
  "confirm-email",
  "login",
  "logout",
  "resend-verification",
  "forgot-password",
  "reset-password",
]);

const ANALYTICS_ENDPOINTS = new Set([
  "summary",
  "trends",
  "pages",
  "sources",
  "custom-events",
  "engagement",
]);

class RequestBodyError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

function errorResponse(
  status: number,
  title: string,
  additionalHeaders?: Headers,
) {
  const headers = new Headers(additionalHeaders);

  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  return Response.json(
    {
      title,
      status,
    },
    {
      status,
      headers,
    },
  );
}

function getConfiguredOrigin(value: string | undefined): string {
  if (!value) {
    throw new Error("Missing origin configuration.");
  }

  const url = new URL(value);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("Invalid origin configuration.");
  }

  return url.origin;
}

function isAllowedRoute(method: string, path: string[]): boolean {
  const [group, resource, section, endpoint] = path;

  if (group === "auth" && path.length === 2) {
    if (method === "GET") {
      return resource === "me" || resource === "csrf";
    }

    return method === "POST" && AUTH_POST_ENDPOINTS.has(resource);
  }

  if (group !== "sites") {
    return false;
  }

  if (path.length === 1) {
    return method === "GET" || method === "POST";
  }

  if (!resource || !GUID_PATTERN.test(resource)) {
    return false;
  }

  if (path.length === 2) {
    return ["GET", "PATCH", "DELETE"].includes(method);
  }

  return (
    method === "GET" &&
    path.length === 4 &&
    section === "analytics" &&
    ANALYTICS_ENDPOINTS.has(endpoint)
  );
}

function getAuthenticationCookies(cookieHeader: string | null): string {
  if (!cookieHeader) {
    return "";
  }

  return cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .filter((cookie) => /^Oryndiq\.(?:Auth(?:C\d+)?|Csrf)=/.test(cookie))
    .join("; ");
}

async function readRequestBody(request: Request): Promise<string | undefined> {
  if (!request.body) {
    return undefined;
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();

  let totalBytes = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();

        throw new RequestBodyError("Request body is too large.", 413);
      }

      body += decoder.decode(value, {
        stream: true,
      });
    }

    body += decoder.decode();
  } finally {
    reader.releaseLock();
  }

  if (totalBytes === 0) {
    return undefined;
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new RequestBodyError("Content type must be application/json.", 415);
  }

  return body;
}

async function proxyRequest(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const { path } = await context.params;
  const method = request.method.toUpperCase();

  if (!isAllowedRoute(method, path)) {
    return errorResponse(404, "API endpoint not found.");
  }

  let apiOrigin: string;
  let webOrigin: string;

  try {
    apiOrigin = getConfiguredOrigin(process.env.ORYNDIQ_API_ORIGIN);

    webOrigin = getConfiguredOrigin(process.env.ORYNDIQ_WEB_ORIGIN);
  } catch {
    return errorResponse(503, "API service is not configured.");
  }

  const isMutation = method !== "GET";

  if (isMutation && request.headers.get("origin") !== webOrigin) {
    return errorResponse(403, "Request origin is not allowed.");
  }

  const upstreamUrl = new URL(`/api/${path.join("/")}`, apiOrigin);

  upstreamUrl.search = new URL(request.url).search;

  let forwardingHeaders: Record<string, string>;

  try {
    forwardingHeaders = getTrustedForwardingHeaders(
      request.headers,
      webOrigin,
      process.env.NODE_ENV === "development",
    );
  } catch {
    return errorResponse(503, "Trusted ingress is unavailable.");
  }

  const headers = new Headers({
    Accept: "application/json",
    ...forwardingHeaders,
  });

  const cookies = getAuthenticationCookies(request.headers.get("cookie"));

  if (cookies) {
    headers.set("Cookie", cookies);
  }

  const csrfToken = request.headers.get("x-csrf-token");

  if (csrfToken) {
    headers.set("X-CSRF-TOKEN", csrfToken);
  }

  let body: string | undefined;

  try {
    if (isMutation) {
      body = await readRequestBody(request);

      if (body !== undefined) {
        headers.set("Content-Type", "application/json");
      }
    }
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return errorResponse(error.status, error.message);
    }

    return errorResponse(400, "Invalid request body.");
  }

  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);

  try {
    const upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: timeout,
    });

    const responseHeaders = new Headers({
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    const retryAfter = upstream.headers.get("retry-after");

    if (retryAfter) {
      responseHeaders.set("Retry-After", retryAfter);
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      await upstream.body?.cancel();

      return errorResponse(502, "Unexpected API redirect.");
    }

    if (upstream.status >= 500) {
      await upstream.body?.cancel();

      return errorResponse(
        upstream.status,
        "The API service encountered an error.",
        responseHeaders,
      );
    }

    const contentType = upstream.headers.get("content-type");

    if (contentType) {
      responseHeaders.set("Content-Type", contentType);
    }

    for (const cookie of upstream.headers.getSetCookie()) {
      responseHeaders.append("Set-Cookie", cookie);
    }

    const hasNoBody = upstream.status === 204 || upstream.status === 205;

    return new Response(hasNoBody ? null : upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    if (timeout.aborted) {
      return errorResponse(504, "The API service timed out.");
    }

    return errorResponse(502, "The API service is unavailable.");
  }
}

export async function GET(request: Request, context: RouteContext) {
  await connection();

  return proxyRequest(request, context);
}

export async function POST(request: Request, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxyRequest(request, context);
}
