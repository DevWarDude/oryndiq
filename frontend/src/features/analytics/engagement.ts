import type { Engagement } from "./api";
import { formatCount } from "./chart";

export function formatEngagementRate(rate: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(rate / 100);
}

export function formatObservedDuration(seconds: number): string {
  if (seconds < 60) {
    return `${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(seconds)}s`;
  }

  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainder}s`;
  }

  return `${minutes}m ${remainder}s`;
}

export function engagementDisplay(data: Engagement) {
  return {
    sessions: formatCount(data.sessions),
    engagedSessions: formatCount(data.engagedSessions),
    rate: data.sessions === 0 ? "—" : formatEngagementRate(data.engagementRate),
    duration:
      data.sessions === 0
        ? "—"
        : formatObservedDuration(data.averageObservedDurationSeconds),
  };
}
