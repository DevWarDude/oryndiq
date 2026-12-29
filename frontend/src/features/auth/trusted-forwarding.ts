import { isIP } from "node:net";

export function getTrustedForwardingHeaders(
  headers: Headers,
  webOrigin: string,
  isDevelopment: boolean,
): Record<string, string> {
  if (isDevelopment) {
    return {};
  }

  if (new URL(webOrigin).protocol !== "https:") {
    throw new Error("Production requires an HTTPS web origin.");
  }

  const clientIp = headers.get("x-oryndiq-client-ip");

  if (!clientIp || !isIP(clientIp) || clientIp.includes("%")) {
    throw new Error("Trusted client IP is unavailable.");
  }

  return {
    "X-Forwarded-For": clientIp,
    "X-Forwarded-Proto": "https",
  };
}
