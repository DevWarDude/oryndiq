import type { PopularPage, TrafficSource, CustomEvent } from "./api";

export type RankedRow = {
  label: string;
  count: number;
  sessions: number;
};

export function pageRankingRows(pages: PopularPage[]): RankedRow[] {
  return pages.map((page) => ({
    label: page.path,
    count: page.pageviews,
    sessions: page.sessions,
  }));
}

export function sourceRankingRows(sources: TrafficSource[]): RankedRow[] {
  return sources.map((source) => ({
    label: source.source,
    count: source.referredPageviews,
    sessions: source.sessions,
  }));
}

export function buildRankingBars(rows: RankedRow[]) {
  const maximum = rows.reduce(
    (current, row) => Math.max(current, row.count),
    0,
  );

  return rows.map((row) => ({
    ...row,
    width: maximum === 0 ? 0 : (row.count / maximum) * 100,
  }));
}

export function eventRankingRows(events: CustomEvent[]): RankedRow[] {
  return events.map((event) => ({
    label: event.eventName,
    count: event.occurrences,
    sessions: event.sessions,
  }));
}
