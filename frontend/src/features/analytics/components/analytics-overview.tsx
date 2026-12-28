"use client";

import type { ReactNode } from "react";

import { useQuery } from "@tanstack/react-query";

import {
  Activity,
  AlertCircle,
  Clock,
  Eye,
  Layers,
  RefreshCw,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "@/features/auth/components/session-gate";

import type { AnalyticsSummary } from "../api";
import { formatCount } from "../chart";

import {
  summaryQueryOptions,
  trafficQueryOptions,
  pagesQueryOptions,
  sourcesQueryOptions,
  eventsQueryOptions,
  engagementQueryOptions,
} from "../queries";

import { useAnalyticsPeriod } from "./analytics-period-provider";

import { TrafficChart } from "./traffic-chart";
import { RankingReport } from "./ranking-report";
import { EngagementReport } from "./engagement-report";
import {
  pageRankingRows,
  sourceRankingRows,
  eventRankingRows,
} from "../ranking";

const metrics = [
  {
    key: "pageviews",
    label: "Pageviews",
    description: "Recorded page views",
    icon: Eye,
  },
  {
    key: "sessions",
    label: "Sessions",
    description: "Distinct tracked sessions",
    icon: Clock,
  },
  {
    key: "customEvents",
    label: "Custom events",
    description: "Tracked interactions",
    icon: Zap,
  },
  {
    key: "totalEvents",
    label: "Total events",
    description: "All recorded events",
    icon: Layers,
  },
] as const;

function MetricCards({ summary }: { summary: AnalyticsSummary }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => {
        const Icon = metric.icon;

        return (
          <article
            key={metric.key}
            className="min-w-0 rounded-panel border border-border bg-card p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {metric.label}
              </h3>

              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-subtle text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </div>
            </div>

            <p
              className="mt-5 break-all font-mono text-3xl font-semibold tracking-tight tabular-nums"
              title={formatCount(summary[metric.key])}
            >
              {formatCount(summary[metric.key])}
            </p>

            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {metric.description}
            </p>
          </article>
        );
      })}
    </div>
  );
}

function MetricSkeletons() {
  return (
    <div
      role="status"
      aria-label="Loading analytics metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {metrics.map((metric) => (
        <div
          key={metric.key}
          className="rounded-panel border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <div className="h-3 w-20 animate-pulse rounded bg-subtle motion-reduce:animate-none" />

            <div className="size-9 animate-pulse rounded-lg bg-subtle motion-reduce:animate-none" />
          </div>

          <div className="mt-6 h-9 w-24 animate-pulse rounded bg-subtle motion-reduce:animate-none" />

          <div className="mt-4 h-3 w-32 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

function ReportError({ title, retry }: { title: string; retry: () => void }) {
  return (
    <section
      role="alert"
      className="rounded-panel border border-border bg-card p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 size-5 shrink-0 text-destructive"
            aria-hidden="true"
          />

          <div>
            <h3 className="text-sm font-semibold">{title}</h3>

            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              This report could not be loaded. Please try again.
            </p>
          </div>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={retry}>
          Try again
        </Button>
      </div>
    </section>
  );
}

function TrafficSkeleton() {
  return (
    <section
      role="status"
      aria-label="Loading daily traffic"
      className="min-h-96 rounded-panel border border-border bg-card p-6"
    >
      <div className="h-5 w-36 animate-pulse rounded bg-subtle motion-reduce:animate-none" />

      <div className="mt-3 h-3 w-56 max-w-full animate-pulse rounded bg-subtle motion-reduce:animate-none" />

      <div className="mt-10 h-10 w-24 animate-pulse rounded bg-subtle motion-reduce:animate-none" />

      <div className="mt-8 h-52 animate-pulse rounded-lg bg-subtle motion-reduce:animate-none" />
    </section>
  );
}

export function AnalyticsOverview({
  siteId,
  emptyState,
}: {
  siteId: string;
  emptyState?: ReactNode;
}) {
  const user = useCurrentUser();
  const { period } = useAnalyticsPeriod();

  const scope = {
    userId: user.id,
    siteId,
    range: period.range,
  };

  const summary = useQuery(summaryQueryOptions(scope));

  const traffic = useQuery(trafficQueryOptions(scope));

  const pages = useQuery(pagesQueryOptions(scope, 10));

  const sources = useQuery(sourcesQueryOptions(scope, 10));

  const events = useQuery(eventsQueryOptions(scope, 10));

  const engagement = useQuery(engagementQueryOptions(scope));

  const refreshing =
    summary.isFetching ||
    traffic.isFetching ||
    pages.isFetching ||
    sources.isFetching ||
    events.isFetching ||
    engagement.isFetching;

  const noActivity =
    summary.isSuccess &&
    summary.data.totalEvents === 0 &&
    traffic.isSuccess &&
    traffic.data.every((row) => row.totalEvents === 0);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-primary" aria-hidden="true" />

            <h2 className="text-sm font-bold">Performance overview</h2>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            Recorded activity for the selected period.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={() => {
            void Promise.all([
              summary.refetch(),
              traffic.refetch(),
              pages.refetch(),
              sources.refetch(),
              events.refetch(),
              engagement.refetch(),
            ]);
          }}
        >
          <RefreshCw
            className={cn(
              "mr-2 size-3.5",
              refreshing && "animate-spin motion-reduce:animate-none",
            )}
            aria-hidden="true"
          />

          {refreshing ? "Refreshing..." : "Refresh data"}
        </Button>
      </div>

      {summary.isPending ? (
        <MetricSkeletons />
      ) : summary.isError ? (
        <ReportError
          title="Unable to load overview metrics"
          retry={() => void summary.refetch()}
        />
      ) : (
        <MetricCards summary={summary.data} />
      )}

      {traffic.isPending ? (
        <TrafficSkeleton />
      ) : traffic.isError ? (
        <ReportError
          title="Unable to load traffic data"
          retry={() => void traffic.refetch()}
        />
      ) : (
        <TrafficChart rows={traffic.data} />
      )}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-5 xl:grid-cols-2">
        <RankingReport
          title="Top pages"
          description="Most visited pages in the selected period."
          labelHeading="Page path"
          countHeading="Views"
          emptyMessage="No pageviews were recorded during this reporting period."
          status={pages.status}
          fetching={pages.isFetching}
          rows={pageRankingRows(pages.data ?? [])}
          retry={() => void pages.refetch()}
        />

        <RankingReport
          title="Traffic sources"
          description="External websites that referred traffic."
          labelHeading="Source"
          countHeading="Views"
          emptyMessage="No external referrals were recorded during this reporting period."
          status={sources.status}
          fetching={sources.isFetching}
          rows={sourceRankingRows(sources.data ?? [])}
          retry={() => void sources.refetch()}
        />
      </div>

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-5 xl:grid-cols-2">
        <RankingReport
          title="Custom events"
          description="Most frequently recorded custom interactions."
          labelHeading="Event name"
          countHeading="Events"
          emptyMessage="No custom events were recorded during this reporting period."
          status={events.status}
          fetching={events.isFetching}
          rows={eventRankingRows(events.data ?? [])}
          retry={() => void events.refetch()}
        />

        <EngagementReport
          status={engagement.status}
          fetching={engagement.isFetching}
          data={engagement.data}
          retry={() => void engagement.refetch()}
        />
      </div>

      {noActivity && emptyState}
    </div>
  );
}
