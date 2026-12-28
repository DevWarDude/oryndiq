"use client";

import { AlertCircle, BarChart3 } from "lucide-react";

import { Button } from "@/components/ui/button";

import { formatCount } from "../chart";

import { buildRankingBars, type RankedRow } from "../ranking";

type RankingReportProps = {
  title: string;
  description: string;
  labelHeading: string;
  countHeading: string;
  emptyMessage: string;
  status: "pending" | "error" | "success";
  fetching: boolean;
  rows: RankedRow[];
  retry: () => void;
};

export function RankingReport({
  title,
  description,
  labelHeading,
  countHeading,
  emptyMessage,
  status,
  fetching,
  rows,
  retry,
}: RankingReportProps) {
  const ranked = buildRankingBars(rows);

  return (
    <section
      aria-label={title}
      aria-busy={fetching}
      className="flex min-w-0 flex-col rounded-panel border border-border bg-card"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border p-5">
        <div className="min-w-0">
          <h2 className="text-base font-bold">{title}</h2>

          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </div>

        <span className="shrink-0 rounded-md border border-border bg-subtle px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
          TOP 10
        </span>
      </div>

      {status === "pending" ? (
        <div
          role="status"
          aria-label={`Loading ${title.toLowerCase()}`}
          className="space-y-6 p-5"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-3">
                <div className="h-3 w-32 max-w-full animate-pulse rounded bg-subtle motion-reduce:animate-none" />

                <div className="h-1.5 w-3/4 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
              </div>

              <div className="h-4 w-10 animate-pulse rounded bg-subtle motion-reduce:animate-none" />

              <div className="h-4 w-10 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      ) : status === "error" ? (
        <div
          role="alert"
          className="flex min-h-64 flex-1 flex-col items-center justify-center p-6 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />

          <p className="mt-4 text-sm font-semibold">
            Unable to load this report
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
      ) : ranked.length === 0 ? (
        <div className="flex min-h-64 flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="flex size-12 items-center justify-center rounded-lg bg-subtle text-muted-foreground">
            <BarChart3 className="size-5" aria-hidden="true" />
          </div>

          <p className="mt-4 text-sm font-semibold">No recorded data</p>

          <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[280px] table-fixed text-left text-xs">
              <caption className="sr-only">{title}</caption>

              <colgroup>
                <col className="w-1/2" />
                <col className="w-1/4" />
                <col className="w-1/4" />
              </colgroup>

              <thead className="bg-subtle/50">
                <tr className="border-b border-border">
                  <th
                    scope="col"
                    className="py-3 pr-2 pl-5 font-medium text-muted-foreground"
                  >
                    {labelHeading}
                  </th>

                  <th
                    scope="col"
                    className="px-2 py-3 text-right font-medium text-muted-foreground"
                  >
                    {countHeading}
                  </th>

                  <th
                    scope="col"
                    className="py-3 pr-5 pl-2 text-right font-medium text-muted-foreground"
                  >
                    Sessions
                  </th>
                </tr>
              </thead>

              <tbody>
                {ranked.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-border transition-colors last:border-0 hover:bg-subtle/40"
                  >
                    <th
                      scope="row"
                      className="py-4 pr-2 pl-5 align-middle font-medium"
                    >
                      <span
                        title={row.label}
                        className="block break-all leading-5"
                      >
                        {row.label}
                      </span>

                      <div
                        aria-hidden="true"
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle"
                      >
                        <div
                          style={{
                            width: `${row.width}%`,
                          }}
                          className="h-full rounded-full bg-primary/70"
                        />
                      </div>
                    </th>

                    <td className="px-2 py-4 text-right align-middle font-mono break-all tabular-nums">
                      {formatCount(row.count)}
                    </td>

                    <td className="py-4 pr-5 pl-2 text-right align-middle font-mono break-all text-muted-foreground tabular-nums">
                      {formatCount(row.sessions)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-[11px] text-muted-foreground">
            <span>Showing {ranked.length} of up to 10 results</span>

            <span>Bars relative to highest count</span>
          </div>
        </>
      )}
    </section>
  );
}
