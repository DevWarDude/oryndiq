"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Globe, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

import { useCurrentUser } from "@/features/auth/components/session-gate";
import { useWebsiteSelection } from "@/features/sites/components/website-selection-provider";
import type { Site } from "@/features/sites/api";

import {
  trafficQueryOptions,
  pagesQueryOptions,
  sourcesQueryOptions,
  eventsQueryOptions,
  engagementQueryOptions,
  type AnalyticsQueryScope,
} from "../queries";

import {
  pageRankingRows,
  sourceRankingRows,
  eventRankingRows,
} from "../ranking";

import { useAnalyticsPeriod } from "./analytics-period-provider";
import { AnalyticsDateControls } from "./analytics-date-controls";
import { TrafficChart } from "./traffic-chart";
import { RankingReport } from "./ranking-report";
import { EngagementReport } from "./engagement-report";

export type ReportView =
  "traffic" | "pages" | "sources" | "events" | "settings";

const titles: Record<ReportView, string> = {
  traffic: "Traffic analytics",
  pages: "Page performance",
  sources: "Traffic sources",
  events: "Custom events",
  settings: "Settings",
};

const descriptions: Record<ReportView, string> = {
  traffic: "Explore daily traffic and session engagement.",
  pages: "Discover your most visited pages.",
  sources: "Understand where referred traffic comes from.",
  events: "Explore meaningful website interactions.",
  settings: "Manage website configuration and appearance.",
};

const actionClass =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary";

function Refresh({
  fetching,
  refresh,
}: {
  fetching: boolean;
  refresh: () => void;
}) {
  return (
    <div className="flex justify-end">
      <Button variant="outline" size="sm" disabled={fetching} onClick={refresh}>
        <RefreshCw
          aria-hidden="true"
          className={`mr-2 size-4 ${
            fetching ? "animate-spin motion-reduce:animate-none" : ""
          }`}
        />
        {fetching ? "Refreshing..." : "Refresh data"}
      </Button>
    </div>
  );
}

function Traffic({ scope }: { scope: AnalyticsQueryScope }) {
  const traffic = useQuery(trafficQueryOptions(scope));
  const engagement = useQuery(engagementQueryOptions(scope));

  return (
    <div className="space-y-5">
      <Refresh
        fetching={traffic.isFetching || engagement.isFetching}
        refresh={() => {
          void Promise.all([traffic.refetch(), engagement.refetch()]);
        }}
      />

      {traffic.isPending ? (
        <div
          role="status"
          aria-label="Loading traffic"
          className="min-h-80 animate-pulse rounded-panel border border-border bg-card motion-reduce:animate-none"
        />
      ) : traffic.isError ? (
        <div
          role="alert"
          className="rounded-panel border border-border bg-card p-6"
        >
          <p>Unable to load traffic analytics.</p>

          <Button
            variant="outline"
            className="mt-4"
            onClick={() => void traffic.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <TrafficChart rows={traffic.data} />
      )}

      <EngagementReport
        status={engagement.status}
        fetching={engagement.isFetching}
        data={engagement.data}
        retry={() => void engagement.refetch()}
      />
    </div>
  );
}

function RankedReport(props: ComponentProps<typeof RankingReport>) {
  return (
    <div className="space-y-5">
      <Refresh fetching={props.fetching} refresh={props.retry} />

      <RankingReport {...props} />
    </div>
  );
}

function Pages({ scope }: { scope: AnalyticsQueryScope }) {
  const query = useQuery(pagesQueryOptions(scope, 10));

  return (
    <RankedReport
      title="Top pages"
      description="Most visited pages in the selected period."
      labelHeading="Page path"
      countHeading="Views"
      emptyMessage="No pageviews were recorded during this period."
      status={query.status}
      fetching={query.isFetching}
      rows={pageRankingRows(query.data ?? [])}
      retry={() => void query.refetch()}
    />
  );
}

function Sources({ scope }: { scope: AnalyticsQueryScope }) {
  const query = useQuery(sourcesQueryOptions(scope, 10));

  return (
    <RankedReport
      title="Traffic sources"
      description="External websites that referred traffic."
      labelHeading="Source"
      countHeading="Views"
      emptyMessage="No external referrals were recorded during this period."
      status={query.status}
      fetching={query.isFetching}
      rows={sourceRankingRows(query.data ?? [])}
      retry={() => void query.refetch()}
    />
  );
}

function Events({ scope }: { scope: AnalyticsQueryScope }) {
  const query = useQuery(eventsQueryOptions(scope, 10));

  return (
    <RankedReport
      title="Custom events"
      description="Most frequently recorded custom interactions."
      labelHeading="Event name"
      countHeading="Events"
      emptyMessage="No custom events were recorded during this period."
      status={query.status}
      fetching={query.isFetching}
      rows={eventRankingRows(query.data ?? [])}
      retry={() => void query.refetch()}
    />
  );
}

function WebsiteSettings({ site }: { site: Site }) {
  return (
    <div className="space-y-5">
      <section className="rounded-panel border border-border bg-card p-6">
        <h2 className="text-base font-bold">Website configuration</h2>

        <dl className="mt-5 divide-y divide-border">
          {[
            ["Website name", site.name],
            ["Domain", site.domain],
            ["Tracking", site.isActive ? "Enabled" : "Paused"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-3 py-4"
            >
              <dt className="text-sm text-muted-foreground">{label}</dt>

              <dd className="break-all text-sm font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <Link href="/dashboard/websites" className={actionClass}>
          Manage websites
        </Link>
      </section>

      <section className="rounded-panel border border-border bg-card p-6">
        <h2 className="font-bold">Tracking installation</h2>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage your tracking snippet and verify activity.
        </p>

        <Link href="/dashboard/installation" className={`${actionClass} mt-5`}>
          Manage installation
        </Link>
      </section>
    </div>
  );
}

export function ReportWorkspace({ view }: { view: ReportView }) {
  const user = useCurrentUser();
  const { period } = useAnalyticsPeriod();

  const { sites, selectedSite, selectSite, status, retry } =
    useWebsiteSelection();

  const scope = selectedSite
    ? {
        userId: user.id,
        siteId: selectedSite.id,
        range: period.range,
      }
    : null;

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 px-5 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header>
        <p className="font-mono text-xs tracking-wider text-primary">
          {view === "settings" ? "WORKSPACE" : "ANALYTICS"}
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {titles[view]}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          {descriptions[view]}
        </p>
      </header>

      {status === "error" ? (
        <section
          role="alert"
          className="rounded-panel border border-border bg-card p-6"
        >
          <p>Unable to load websites.</p>

          <Button
            variant="outline"
            className="mt-4"
            onClick={() => void retry()}
          >
            Try again
          </Button>
        </section>
      ) : status !== "success" ? (
        <div
          role="status"
          aria-label="Loading websites"
          className="h-24 animate-pulse rounded-panel border border-border bg-card motion-reduce:animate-none"
        />
      ) : !selectedSite || !scope ? (
        <section className="rounded-panel border border-border bg-card p-8 text-center">
          <Globe className="mx-auto size-8 text-primary" aria-hidden="true" />

          <h2 className="mt-4 font-bold">Add your first website</h2>

          <Link href="/dashboard/websites" className={`${actionClass} mt-5`}>
            Manage websites
          </Link>
        </section>
      ) : (
        <>
          <section className="rounded-panel border border-border bg-card p-5">
            <label
              htmlFor="report-site"
              className="text-xs font-semibold text-muted-foreground"
            >
              Selected website
            </label>

            <select
              id="report-site"
              value={selectedSite.id}
              onChange={(event) => selectSite(event.target.value)}
              className="mt-2 block min-h-11 w-full max-w-md rounded-lg border border-border bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name} — {site.domain}
                </option>
              ))}
            </select>

            <p className="mt-3 text-xs text-muted-foreground">
              {selectedSite.isActive
                ? "Collection enabled"
                : "Collection paused"}
            </p>
          </section>

          {view === "settings" ? (
            <WebsiteSettings site={selectedSite} />
          ) : (
            <>
              <AnalyticsDateControls />

              {view === "traffic" && <Traffic scope={scope} />}
              {view === "pages" && <Pages scope={scope} />}
              {view === "sources" && <Sources scope={scope} />}
              {view === "events" && <Events scope={scope} />}
            </>
          )}
        </>
      )}

      {view === "settings" && (
        <section className="flex items-center justify-between gap-4 rounded-panel border border-border bg-card p-6">
          <div>
            <h2 className="font-bold">Appearance</h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Choose light, dark or system theme.
            </p>
          </div>

          <ThemeSwitcher />
        </section>
      )}
    </div>
  );
}
