"use client";

import { useState, type FormEvent } from "react";

import { CalendarDays } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import {
  inclusiveEnd,
  todayUtc,
  validateCustomRange,
  type PresetDays,
} from "../range";

import { useAnalyticsPeriod } from "./analytics-period-provider";

const presets: {
  days: PresetDays;
  label: string;
}[] = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

export function AnalyticsDateControls() {
  const { period, choosePeriod } = useAnalyticsPeriod();

  const [customOpen, setCustomOpen] = useState(
    period.preference.kind === "custom",
  );

  const [from, setFrom] = useState(period.range.from);

  const [through, setThrough] = useState(inclusiveEnd(period.range));

  const [error, setError] = useState<string | null>(null);

  function choosePreset(days: PresetDays) {
    choosePeriod({ kind: "preset", days });

    setCustomOpen(false);
    setError(null);
  }

  function openCustom() {
    setFrom(period.range.from);
    setThrough(inclusiveEnd(period.range));

    setCustomOpen(true);
    setError(null);
  }

  function applyCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = validateCustomRange(from, through);

    if (!result.valid) {
      setError(result.error);
      return;
    }

    choosePeriod({
      kind: "custom",
      from,
      through,
    });

    setError(null);
  }

  return (
    <section className="min-w-0 rounded-panel border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-subtle text-primary">
            <CalendarDays className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h2 className="text-sm font-bold">Reporting period</h2>

            <p
              aria-live="polite"
              className="mt-1 font-mono text-[11px] text-muted-foreground"
            >
              {period.range.from} — {inclusiveEnd(period.range)} UTC
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Analytics reporting period"
          className="flex flex-wrap gap-1 rounded-lg border border-border bg-subtle p-1"
        >
          {presets.map((preset) => {
            const active =
              !customOpen &&
              period.preference.kind === "preset" &&
              period.preference.days === preset.days;

            return (
              <button
                key={preset.days}
                type="button"
                aria-pressed={active}
                onClick={() => choosePreset(preset.days)}
                className={cn(
                  "min-h-9 rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                  active
                    ? "bg-card text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={customOpen}
            onClick={openCustom}
            className={cn(
              "min-h-9 rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary",
              customOpen
                ? "bg-card text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Custom
          </button>
        </div>
      </div>

      {customOpen && (
        <form
          noValidate
          onSubmit={applyCustom}
          className="mt-5 space-y-3 border-t border-border pt-5"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1 basis-40">
              <label htmlFor="analytics-from" className="text-xs font-semibold">
                Start date
              </label>

              <Input
                id="analytics-from"
                type="date"
                value={from}
                max={todayUtc()}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setError(null);
                }}
                className="mt-2 min-h-10"
              />
            </div>

            <div className="min-w-0 flex-1 basis-40">
              <label
                htmlFor="analytics-through"
                className="text-xs font-semibold"
              >
                End date
              </label>

              <Input
                id="analytics-through"
                type="date"
                value={through}
                max={todayUtc()}
                onChange={(event) => {
                  setThrough(event.target.value);
                  setError(null);
                }}
                className="mt-2 min-h-10"
              />
            </div>

            <Button type="submit" className="min-h-10">
              Apply range
            </Button>
          </div>

          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Choose up to 90 calendar days. All dates use UTC.
            </p>
          )}
        </form>
      )}
    </section>
  );
}
