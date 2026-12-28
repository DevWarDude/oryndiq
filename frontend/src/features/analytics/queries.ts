import { queryOptions } from "@tanstack/react-query";

import { privateQueryKey } from "../auth/session";

import {
  getAnalyticsSummary,
  getDailyTraffic,
  getPopularPages,
  getTrafficSources,
  getCustomEvents,
  getEngagement,
  type AnalyticsRange,
} from "./api";

export type AnalyticsQueryScope = {
  userId: string;
  siteId: string;
  range: AnalyticsRange;
};

type Report =
  "summary" | "trends" | "pages" | "sources" | "custom-events" | "engagement";

export function analyticsQueryKey(
  scope: AnalyticsQueryScope,
  report: Report,
  limit?: number,
) {
  return privateQueryKey(
    scope.userId,
    "analytics",
    scope.siteId,
    report,
    scope.range.from,
    scope.range.to,
    ...(limit === undefined ? [] : [limit]),
  );
}

export function summaryQueryOptions(scope: AnalyticsQueryScope) {
  return queryOptions({
    queryKey: analyticsQueryKey(scope, "summary"),
    queryFn: ({ signal }) =>
      getAnalyticsSummary(scope.siteId, scope.range, signal),
  });
}

export function trafficQueryOptions(scope: AnalyticsQueryScope) {
  return queryOptions({
    queryKey: analyticsQueryKey(scope, "trends"),
    queryFn: ({ signal }) => getDailyTraffic(scope.siteId, scope.range, signal),
  });
}

export function pagesQueryOptions(scope: AnalyticsQueryScope, limit = 10) {
  return queryOptions({
    queryKey: analyticsQueryKey(scope, "pages", limit),
    queryFn: ({ signal }) =>
      getPopularPages(scope.siteId, scope.range, { signal, limit }),
  });
}

export function sourcesQueryOptions(scope: AnalyticsQueryScope, limit = 10) {
  return queryOptions({
    queryKey: analyticsQueryKey(scope, "sources", limit),
    queryFn: ({ signal }) =>
      getTrafficSources(scope.siteId, scope.range, { signal, limit }),
  });
}

export function eventsQueryOptions(scope: AnalyticsQueryScope, limit = 10) {
  return queryOptions({
    queryKey: analyticsQueryKey(scope, "custom-events", limit),
    queryFn: ({ signal }) =>
      getCustomEvents(scope.siteId, scope.range, { signal, limit }),
  });
}

export function engagementQueryOptions(scope: AnalyticsQueryScope) {
  return queryOptions({
    queryKey: analyticsQueryKey(scope, "engagement"),
    queryFn: ({ signal }) => getEngagement(scope.siteId, scope.range, signal),
  });
}
