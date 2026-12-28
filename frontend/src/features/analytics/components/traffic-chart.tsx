"use client";

import { useId, useMemo, useState, type PointerEvent } from "react";

import { Activity } from "lucide-react";

import { cn } from "@/lib/utils";

import type { DailyTraffic } from "../api";

import {
  buildTrafficPlot,
  formatAxisCount,
  formatCount,
  formatTrafficDate,
  nearestTrafficIndex,
  trafficLabelIndices,
  trafficMetrics,
  type TrafficMetric,
} from "../chart";

export function TrafficChart({ rows }: { rows: DailyTraffic[] }) {
  const gradientId = useId();
  const dateSelectId = useId();

  const [metric, setMetric] = useState<TrafficMetric>("pageviews");

  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const plot = useMemo(() => buildTrafficPlot(rows, metric), [rows, metric]);

  const selected =
    plot.points.find((point) => point.date === selectedDate) ??
    plot.points.at(-1);

  const metricLabel =
    trafficMetrics.find((item) => item.key === metric)?.label ?? "Pageviews";

  function explorePoint(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();

    if (bounds.width <= 0) return;

    const index = nearestTrafficIndex(
      (event.clientX - bounds.left) / bounds.width,
      plot.points.length,
    );

    const point = plot.points[index];

    if (point) {
      setSelectedDate(point.date);
    }
  }

  return (
    <section className="min-w-0 rounded-panel border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-primary">
            <Activity className="size-5" aria-hidden="true" />
          </div>

          <div>
            <h2 className="text-base font-bold">Traffic overview</h2>

            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Daily activity across your reporting period.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Traffic metric"
          className="flex flex-wrap gap-1 rounded-lg border border-border bg-subtle p-1"
        >
          {trafficMetrics.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={metric === item.key}
              onClick={() => setMetric(item.key)}
              className={cn(
                "min-h-9 rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                metric === item.key
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {selected ? (
        <>
          <div className="p-5 sm:p-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {formatTrafficDate(selected.date, true)}
                </p>

                <div className="mt-2 flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-3xl font-semibold tracking-tight sm:text-4xl">
                    {formatCount(selected.value)}
                  </span>

                  <span className="text-xs text-muted-foreground">
                    {metricLabel}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor={dateSelectId}
                  className="text-[11px] font-semibold text-muted-foreground"
                >
                  Explore a day
                </label>

                <select
                  id={dateSelectId}
                  value={selected.date}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="min-h-10 rounded-md border border-border bg-card px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {plot.points.map((point) => (
                    <option key={point.date} value={point.date}>
                      {formatTrafficDate(point.date, true)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-2"
              aria-hidden="true"
            >
              <div className="relative h-52 sm:h-64">
                {plot.ticks.map((tick, index) => (
                  <span
                    key={index}
                    style={{ top: `${index * 25}%` }}
                    className="absolute right-1 -translate-y-1/2 font-mono text-[10px] text-muted-foreground"
                  >
                    {formatAxisCount(tick)}
                  </span>
                ))}
              </div>

              <div>
                <div
                  onPointerMove={(event) => {
                    if (event.pointerType !== "touch") {
                      explorePoint(event);
                    }
                  }}
                  onPointerDown={explorePoint}
                  className="relative h-52 cursor-crosshair sm:h-64"
                >
                  {plot.ticks.map((_, index) => (
                    <div
                      key={index}
                      style={{ top: `${index * 25}%` }}
                      className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border"
                    />
                  ))}

                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-primary"
                  >
                    <defs>
                      <linearGradient
                        id={gradientId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="currentColor"
                          stopOpacity="0.2"
                        />
                        <stop
                          offset="100%"
                          stopColor="currentColor"
                          stopOpacity="0.01"
                        />
                      </linearGradient>
                    </defs>

                    {plot.area && (
                      <path d={plot.area} fill={`url(#${gradientId})`} />
                    )}

                    <path
                      d={plot.line}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <div
                    style={{ left: `${selected.x}%` }}
                    className="pointer-events-none absolute inset-y-0 border-l border-dashed border-primary/50"
                  />

                  <div
                    style={{
                      left: `${selected.x}%`,
                      top: `${selected.y}%`,
                    }}
                    className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary ring-2 ring-primary/20"
                  />
                </div>

                <div className="relative mt-4 h-5">
                  {trafficLabelIndices(plot.points.length).map(
                    (index, labelIndex, indices) => {
                      const point = plot.points[index];

                      return (
                        <span
                          key={point.date}
                          style={{ left: `${point.x}%` }}
                          className={cn(
                            "absolute whitespace-nowrap font-mono text-[10px] text-muted-foreground",
                            indices.length === 1
                              ? "-translate-x-1/2"
                              : labelIndex === 0
                                ? ""
                                : labelIndex === indices.length - 1
                                  ? "-translate-x-full"
                                  : "-translate-x-1/2",
                            labelIndex > 0 && labelIndex < indices.length - 1
                              ? "hidden sm:block"
                              : "",
                          )}
                        >
                          {formatTrafficDate(point.date)}
                        </span>
                      );
                    },
                  )}
                </div>
              </div>
            </div>

            {plot.maximum === 0 && (
              <p className="mt-5 rounded-md bg-subtle px-4 py-3 text-xs leading-5 text-muted-foreground">
                No {metricLabel.toLowerCase()} were recorded during this
                reporting period.
              </p>
            )}
          </div>

          <details className="border-t border-border px-5 py-4 sm:px-6">
            <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">
              View daily data
            </summary>

            <div className="mt-4 max-h-72 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b border-border">
                    <th
                      scope="col"
                      className="py-3 font-medium text-muted-foreground"
                    >
                      Date (UTC)
                    </th>

                    <th
                      scope="col"
                      className="py-3 text-right font-medium text-muted-foreground"
                    >
                      {metricLabel}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {plot.points.map((point) => (
                    <tr
                      key={point.date}
                      className="border-b border-border last:border-0"
                    >
                      <td className="py-3">
                        {formatTrafficDate(point.date, true)}
                      </td>

                      <td className="py-3 text-right font-mono">
                        {formatCount(point.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <div className="flex min-h-72 items-center justify-center p-8 text-center">
          <div>
            <Activity className="mx-auto size-8 text-muted-foreground" />

            <p className="mt-4 text-sm font-semibold">
              No daily traffic records
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              Try another reporting period.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
