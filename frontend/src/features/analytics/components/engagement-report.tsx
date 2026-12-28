"use client";

import { Activity, AlertCircle, Clock, Users } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Engagement } from "../api";
import { engagementDisplay } from "../engagement";

type EngagementReportProps = {
  status: "pending" | "error" | "success";
  fetching: boolean;
  data: Engagement | undefined;
  retry: () => void;
};

export function EngagementReport({
  status,
  fetching,
  data,
  retry,
}: EngagementReportProps) {
  const display = data ? engagementDisplay(data) : null;

  return (
    <section
      aria-label="Engagement"
      aria-busy={fetching}
      className="flex min-w-0 flex-col rounded-panel border border-border bg-card"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border p-5">
        <div>
          <h2 className="text-base font-bold">Engagement</h2>

          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Understand how sessions interact with your website.
          </p>
        </div>

        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-primary">
          <Activity className="size-4" aria-hidden="true" />
        </div>
      </header>

      {status === "pending" ? (
        <div
          role="status"
          aria-label="Loading engagement analytics"
          className="space-y-5 p-5"
        >
          <div className="h-10 w-32 animate-pulse rounded bg-subtle motion-reduce:animate-none" />

          <div className="h-2 animate-pulse rounded-full bg-subtle motion-reduce:animate-none" />

          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="h-20 animate-pulse rounded-lg bg-subtle motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>
      ) : status === "error" || !data || !display ? (
        <div
          role="alert"
          className="flex min-h-64 flex-1 flex-col items-center justify-center p-6 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />

          <p className="mt-4 text-sm font-semibold">
            Unable to load engagement
          </p>

          <p className="mt-2 text-xs text-muted-foreground">
            Please try again.
          </p>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={fetching}
            onClick={retry}
            className="mt-5"
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-semibold text-muted-foreground">
            Engagement rate
          </p>

          <p className="mt-3 font-mono text-4xl font-semibold tracking-tight">
            {display.rate}
          </p>

          <div
            aria-hidden="true"
            className="mt-5 h-2 overflow-hidden rounded-full bg-subtle"
          >
            <div
              style={{
                width: `${data.engagementRate}%`,
              }}
              className="h-full rounded-full bg-primary"
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            {data.sessions === 0
              ? "No sessions were recorded during this period."
              : `${display.engagedSessions} of ${display.sessions} sessions were engaged.`}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-border bg-subtle/40 p-4">
              <Users className="size-4 text-primary" aria-hidden="true" />

              <p className="mt-3 text-xs text-muted-foreground">
                Total sessions
              </p>

              <p className="mt-2 break-all font-mono text-xl font-semibold">
                {display.sessions}
              </p>
            </div>

            <div className="min-w-0 rounded-lg border border-border bg-subtle/40 p-4">
              <Activity className="size-4 text-primary" aria-hidden="true" />

              <p className="mt-3 text-xs text-muted-foreground">
                Engaged sessions
              </p>

              <p className="mt-2 break-all font-mono text-xl font-semibold">
                {display.engagedSessions}
              </p>
            </div>

            <div className="min-w-0 rounded-lg border border-border bg-subtle/40 p-4 sm:col-span-2">
              <Clock className="size-4 text-primary" aria-hidden="true" />

              <p className="mt-3 text-xs text-muted-foreground">
                Average observed duration
              </p>

              <p className="mt-2 font-mono text-xl font-semibold">
                {display.duration}
              </p>

              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                Average interval between the first and last recorded events in a
                session. This is not measured time spent on the website.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
