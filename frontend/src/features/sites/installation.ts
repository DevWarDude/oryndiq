import { apiGet } from "../../lib/api/client";
import { isGuid, sitePath } from "./api";

export type TrackingRange = {
  from: string;
  to: string;
};

function isLoopback(hostname: string): boolean {
  return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}

export function resolveTrackerOrigin(value: string | undefined): string | null {
  if (!value?.trim()) {
    return null;
  }

  try {
    const url = new URL(value);

    const allowedProtocol =
      url.protocol === "https:" ||
      (url.protocol === "http:" && isLoopback(url.hostname));

    if (
      !allowedProtocol ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

export function buildTrackingCode(
  origin: string | undefined,
  trackingId: string,
) {
  const resolved = resolveTrackerOrigin(origin);

  if (!resolved || !isGuid(trackingId)) {
    return null;
  }

  const src = `${resolved}/tracker.js`;
  const id = trackingId.toLowerCase();

  return {
    html: [
      "<script",
      `  src="${src}"`,
      `  data-site="${id}"`,
      "  defer",
      "></script>",
    ].join("\n"),

    nextjs: [
      "<Script",
      `  src="${src}"`,
      `  data-site="${id}"`,
      '  strategy="afterInteractive"',
      "/>",
    ].join("\n"),

    isLocal: isLoopback(new URL(resolved).hostname),
  };
}

export function recentTrackingRange(now = new Date()): TrackingRange {
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );

  const start = new Date(end.getTime() - 30 * 86_400_000);

  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

function decodeTrackingActivity(data: unknown) {
  if (
    typeof data !== "object" ||
    data === null ||
    !("totalEvents" in data) ||
    typeof data.totalEvents !== "number" ||
    !Number.isSafeInteger(data.totalEvents) ||
    data.totalEvents < 0
  ) {
    throw new Error("Invalid tracking activity response.");
  }

  return {
    totalEvents: data.totalEvents,
  };
}

export async function getTrackingActivity(
  siteId: string,
  range: TrackingRange,
  signal?: AbortSignal,
) {
  return apiGet(`${sitePath(siteId)}/analytics/summary`, {
    query: {
      from: range.from,
      to: range.to,
    },
    signal,
    decode: decodeTrackingActivity,
  });
}
