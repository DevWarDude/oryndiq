import type { AnalyticsRange } from "./api";

const DAY_MS = 86_400_000;

export const MAX_RANGE_DAYS = 90;

export type PresetDays = 1 | 7 | 30 | 90;

export type RangePreference =
  | {
      kind: "preset";
      days: PresetDays;
    }
  | {
      kind: "custom";
      from: string;
      through: string;
    };

export type AnalyticsPeriod = {
  preference: RangePreference;
  range: AnalyticsRange;
};

function parseDate(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) {
    return null;
  }

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);

  if (!Number.isFinite(timestamp) || dateString(timestamp) !== value) {
    return null;
  }

  return timestamp;
}

function dateString(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function todayUtc(now = new Date()): string {
  return dateString(now.getTime());
}

export function presetRange(
  days: PresetDays,
  now = new Date(),
): AnalyticsRange {
  const today = Date.parse(`${todayUtc(now)}T00:00:00.000Z`);

  return {
    from: dateString(today - (days - 1) * DAY_MS),
    to: dateString(today + DAY_MS),
  };
}

export function inclusiveEnd(range: AnalyticsRange): string {
  return dateString(Date.parse(`${range.to}T00:00:00.000Z`) - DAY_MS);
}

export function validateCustomRange(
  from: string,
  through: string,
  now = new Date(),
): { valid: true; range: AnalyticsRange } | { valid: false; error: string } {
  const start = parseDate(from);
  const end = parseDate(through);

  if (start === null || end === null) {
    return {
      valid: false,
      error: "Enter valid start and end dates.",
    };
  }

  if (end < start) {
    return {
      valid: false,
      error: "End date cannot precede the start date.",
    };
  }

  if (through > todayUtc(now)) {
    return {
      valid: false,
      error: "End date cannot be in the future.",
    };
  }

  const days = (end - start) / DAY_MS + 1;

  if (days > MAX_RANGE_DAYS) {
    return {
      valid: false,
      error: "Select a period of no more than 90 days.",
    };
  }

  return {
    valid: true,
    range: {
      from,
      to: dateString(end + DAY_MS),
    },
  };
}

export function resolveAnalyticsPeriod(
  preference: unknown,
  now = new Date(),
): AnalyticsPeriod {
  if (typeof preference === "object" && preference !== null) {
    const value = preference as Record<string, unknown>;

    if (
      value.kind === "preset" &&
      (value.days === 1 ||
        value.days === 7 ||
        value.days === 30 ||
        value.days === 90)
    ) {
      return {
        preference: {
          kind: "preset",
          days: value.days,
        },
        range: presetRange(value.days, now),
      };
    }

    if (
      value.kind === "custom" &&
      typeof value.from === "string" &&
      typeof value.through === "string"
    ) {
      const result = validateCustomRange(value.from, value.through, now);

      if (result.valid) {
        return {
          preference: {
            kind: "custom",
            from: value.from,
            through: value.through,
          },
          range: result.range,
        };
      }
    }
  }

  return {
    preference: {
      kind: "preset",
      days: 7,
    },
    range: presetRange(7, now),
  };
}

export function rangeStorageKey(userId: string): string {
  return `oryndiq:analytics-period:${userId}`;
}
