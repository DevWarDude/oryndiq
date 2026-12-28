import type { DailyTraffic } from "./api";

export type TrafficMetric =
  "pageviews" | "sessions" | "customEvents" | "totalEvents";

export const trafficMetrics: {
  key: TrafficMetric;
  label: string;
}[] = [
  { key: "pageviews", label: "Pageviews" },
  { key: "sessions", label: "Sessions" },
  { key: "customEvents", label: "Custom events" },
  { key: "totalEvents", label: "Total events" },
];

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatAxisCount(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatTrafficDate(date: string, full = false): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(full ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function buildTrafficPlot(rows: DailyTraffic[], metric: TrafficMetric) {
  const ordered = [...rows].sort((a, b) => a.date.localeCompare(b.date));

  const maximum = ordered.reduce(
    (current, row) => Math.max(current, row[metric]),
    0,
  );

  const ceiling = Math.max(
    4,
    Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(maximum / 4) * 4),
  );

  const points = ordered.map((row, index) => ({
    date: row.date,
    value: row[metric],
    x: ordered.length === 1 ? 50 : (index / (ordered.length - 1)) * 100,
    y: 100 - (row[metric] / ceiling) * 100,
  }));

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const area =
    points.length > 1
      ? `${line} L ${points[points.length - 1].x} 100 L ${points[0].x} 100 Z`
      : "";

  const ticks = Array.from({ length: 5 }, (_, index) =>
    Math.round(ceiling * (1 - index / 4)),
  );

  return {
    points,
    line,
    area,
    ticks,
    maximum,
  };
}

export function nearestTrafficIndex(fraction: number, count: number): number {
  if (count <= 0 || !Number.isFinite(fraction)) {
    return -1;
  }

  const position = Math.min(1, Math.max(0, fraction));

  return Math.round(position * (count - 1));
}

export function trafficLabelIndices(count: number): number[] {
  if (count <= 0) return [];

  if (count <= 4) {
    return Array.from({ length: count }, (_, index) => index);
  }

  return Array.from({ length: 4 }, (_, index) =>
    Math.round((index / 3) * (count - 1)),
  );
}
