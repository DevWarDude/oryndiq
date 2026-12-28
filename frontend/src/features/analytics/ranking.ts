import type { PopularPage, TrafficSource } from "./api";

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
