import { apiGet } from "../../lib/api/client";
import { sitePath } from "../sites/api";

export type AnalyticsRange = {
  from: string;
  to: string;
};

export type AnalyticsSummary = {
  pageviews: number;
  sessions: number;
  customEvents: number;
  totalEvents: number;
};

export type DailyTraffic = AnalyticsSummary & {
  date: string;
};

export type PopularPage = {
  path: string;
  pageviews: number;
  sessions: number;
};

export type TrafficSource = {
  source: string;
  referredPageviews: number;
  sessions: number;
};

export type CustomEvent = {
  eventName: string;
  occurrences: number;
  sessions: number;
};

export type Engagement = {
  sessions: number;
  engagedSessions: number;
  averageObservedDurationSeconds: number;
  engagementRate: number;
};

type Report =
  "summary" | "trends" | "pages" | "sources" | "custom-events" | "engagement";

type ReportOptions = {
  signal?: AbortSignal;
  limit?: number;
};

function readRecord(data: unknown): Record<string, unknown> {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("Invalid analytics record.");
  }

  return data as Record<string, unknown>;
}

function readCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Invalid analytics count.");
  }

  return value;
}

function readNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error("Invalid analytics value.");
  }

  return value;
}

function readText(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Invalid analytics text.");
  }

  return value;
}

function readDate(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000-")
  ) {
    throw new Error("Invalid analytics date.");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error("Invalid analytics date.");
  }

  return value;
}

function decodeSummary(data: unknown): AnalyticsSummary {
  const value = readRecord(data);

  return {
    pageviews: readCount(value.pageviews),
    sessions: readCount(value.sessions),
    customEvents: readCount(value.customEvents),
    totalEvents: readCount(value.totalEvents),
  };
}

function decodeDailyTraffic(data: unknown): DailyTraffic {
  const value = readRecord(data);

  return {
    date: readDate(value.date),
    ...decodeSummary(value),
  };
}

function decodePopularPage(data: unknown): PopularPage {
  const value = readRecord(data);

  return {
    path: readText(value.path),
    pageviews: readCount(value.pageviews),
    sessions: readCount(value.sessions),
  };
}

function decodeTrafficSource(data: unknown): TrafficSource {
  const value = readRecord(data);

  return {
    source: readText(value.source),
    referredPageviews: readCount(value.referredPageviews),
    sessions: readCount(value.sessions),
  };
}

function decodeCustomEvent(data: unknown): CustomEvent {
  const value = readRecord(data);

  return {
    eventName: readText(value.eventName),
    occurrences: readCount(value.occurrences),
    sessions: readCount(value.sessions),
  };
}

function decodeEngagement(data: unknown): Engagement {
  const value = readRecord(data);

  const sessions = readCount(value.sessions);
  const engagedSessions = readCount(value.engagedSessions);
  const engagementRate = readNumber(value.engagementRate);

  if (engagedSessions > sessions || engagementRate > 100) {
    throw new Error("Invalid engagement metrics.");
  }

  return {
    sessions,
    engagedSessions,
    averageObservedDurationSeconds: readNumber(
      value.averageObservedDurationSeconds,
    ),
    engagementRate,
  };
}

function decodeRows<T>(data: unknown, decode: (row: unknown) => T): T[] {
  if (!Array.isArray(data)) {
    throw new Error("Invalid analytics list.");
  }

  return data.map(decode);
}

async function getReport<T>(
  siteId: string,
  report: Report,
  range: AnalyticsRange,
  decode: (data: unknown) => T,
  options: ReportOptions = {},
): Promise<T> {
  const { signal, limit } = options;

  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > 100)
  ) {
    throw new RangeError("Analytics limit must be between 1 and 100.");
  }

  return apiGet(`${sitePath(siteId)}/analytics/${report}`, {
    query: {
      from: range.from,
      to: range.to,
      ...(limit === undefined ? {} : { limit }),
    },
    signal,
    decode,
  });
}

export function getAnalyticsSummary(
  siteId: string,
  range: AnalyticsRange,
  signal?: AbortSignal,
): Promise<AnalyticsSummary> {
  return getReport(siteId, "summary", range, decodeSummary, { signal });
}

export function getDailyTraffic(
  siteId: string,
  range: AnalyticsRange,
  signal?: AbortSignal,
): Promise<DailyTraffic[]> {
  return getReport(
    siteId,
    "trends",
    range,
    (data) => decodeRows(data, decodeDailyTraffic),
    { signal },
  );
}

export function getPopularPages(
  siteId: string,
  range: AnalyticsRange,
  options?: ReportOptions,
): Promise<PopularPage[]> {
  return getReport(
    siteId,
    "pages",
    range,
    (data) => decodeRows(data, decodePopularPage),
    options,
  );
}

export function getTrafficSources(
  siteId: string,
  range: AnalyticsRange,
  options?: ReportOptions,
): Promise<TrafficSource[]> {
  return getReport(
    siteId,
    "sources",
    range,
    (data) => decodeRows(data, decodeTrafficSource),
    options,
  );
}

export function getCustomEvents(
  siteId: string,
  range: AnalyticsRange,
  options?: ReportOptions,
): Promise<CustomEvent[]> {
  return getReport(
    siteId,
    "custom-events",
    range,
    (data) => decodeRows(data, decodeCustomEvent),
    options,
  );
}

export function getEngagement(
  siteId: string,
  range: AnalyticsRange,
  signal?: AbortSignal,
): Promise<Engagement> {
  return getReport(siteId, "engagement", range, decodeEngagement, { signal });
}
