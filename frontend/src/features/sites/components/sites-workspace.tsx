"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useWebsiteSelection } from "./website-selection-provider";
import { useQuery } from "@tanstack/react-query";

import {
  Activity,
  AlertCircle,
  Globe,
  PauseCircle,
  RefreshCw,
  Search,
  Plus,
  Pencil,
  PlayCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { ApiError, getApiErrorMessage } from "@/lib/api/client";

import { useCurrentUser } from "@/features/auth/components/session-gate";

import type { Site } from "../api";
import { SiteActionDialog } from "./site-action-dialog";
import { sitesQueryOptions } from "../queries";

import {
  filterSites,
  getSiteCounts,
  type SiteStatusFilter,
} from "../site-list";

const filters: {
  value: SiteStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All websites" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function SiteCard({ site }: { site: Site }) {
  const router = useRouter();

  const { selectedSite, selectSite } = useWebsiteSelection();

  const isSelected = selectedSite?.id === site.id;

  function openDashboard() {
    if (selectSite(site.id)) {
      router.push("/dashboard");
    }
  }

  return (
    <li className="min-w-0 rounded-panel border border-border bg-card p-5 transition-colors hover:border-primary/40 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
          <Globe className="size-5" aria-hidden="true" />
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold",
            site.isActive ? "text-success" : "text-muted-foreground",
          )}
        >
          <span className="size-1.5 rounded-full bg-current" />

          {site.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      <div className="mt-5 min-w-0">
        <h2 className="break-words text-lg font-bold tracking-tight">
          {site.name}
        </h2>

        <p className="mt-1 break-all text-sm text-muted-foreground">
          {site.domain}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="text-[11px] text-muted-foreground">Date added (UTC)</p>

          <p className="mt-1 font-mono text-xs font-medium">
            {dateFormatter.format(new Date(site.createdAt))}
          </p>
        </div>

        <div
          className={cn(
            "flex items-center gap-1.5 text-xs font-medium",
            site.isActive ? "text-success" : "text-muted-foreground",
          )}
        >
          {site.isActive ? (
            <Activity className="size-3.5" aria-hidden="true" />
          ) : (
            <PauseCircle className="size-3.5" aria-hidden="true" />
          )}

          {site.isActive ? "Collection enabled" : "Collection paused"}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
        <SiteActionDialog
          action="rename"
          site={site}
          trigger={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-9 gap-2"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Rename
            </Button>
          }
        />

        <SiteActionDialog
          action={site.isActive ? "pause" : "resume"}
          site={site}
          trigger={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-9 gap-2"
            >
              {site.isActive ? (
                <PauseCircle className="size-3.5" aria-hidden="true" />
              ) : (
                <PlayCircle className="size-3.5" aria-hidden="true" />
              )}

              {site.isActive ? "Pause tracking" : "Resume tracking"}
            </Button>
          }
        />
      </div>

      <Button
        type="button"
        variant={isSelected ? "default" : "outline"}
        onClick={openDashboard}
        aria-label={`Open dashboard for ${site.name}`}
        className="mt-4 min-h-10 w-full"
      >
        {isSelected ? "Selected · Open dashboard" : "Open dashboard"}
      </Button>
    </li>
  );
}

function WebsiteSkeletons() {
  return (
    <div
      role="status"
      aria-label="Loading websites"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className="space-y-5 rounded-panel border border-border bg-card p-6 motion-safe:animate-pulse"
        >
          <div className="flex justify-between">
            <div className="size-11 rounded-lg bg-subtle" />
            <div className="h-6 w-16 rounded-full bg-subtle" />
          </div>

          <div className="space-y-2">
            <div className="h-5 w-3/5 rounded bg-subtle" />
            <div className="h-4 w-2/5 rounded bg-subtle" />
          </div>

          <div className="h-10 border-t border-border pt-4">
            <div className="h-3 w-1/3 rounded bg-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SitesWorkspace() {
  const user = useCurrentUser();

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState<SiteStatusFilter>("all");

  const query = useQuery(sitesQueryOptions(user.id));

  const sites = query.data ?? [];

  const counts = getSiteCounts(sites);

  const visibleSites = filterSites(sites, search, status);

  const summary = [
    {
      label: "Total websites",
      value: counts.total,
      icon: Globe,
      className: "text-primary",
    },
    {
      label: "Active websites",
      value: counts.active,
      icon: Activity,
      className: "text-success",
    },
    {
      label: "Inactive websites",
      value: counts.inactive,
      icon: PauseCircle,
      className: "text-muted-foreground",
    },
  ];

  const unauthorized =
    query.error instanceof ApiError && query.error.status === 401;

  function clearFilters() {
    setSearch("");
    setStatus("all");
  }

  return (
    <main className="mx-auto max-w-[1440px] space-y-7 px-4 py-6 sm:px-6 sm:py-8 xl:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-medium tracking-widest text-primary uppercase">
            Workspace
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.045em]">
            Websites
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Manage the websites connected to your Oryndiq workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => {
              void query.refetch();
            }}
            className="min-h-10 gap-2"
          >
            <RefreshCw
              className={cn(
                "size-4",
                query.isFetching && "motion-safe:animate-spin",
              )}
              aria-hidden="true"
            />
            Refresh
          </Button>
          {query.isSuccess && (
            <SiteActionDialog
              action="create"
              onSaved={clearFilters}
              trigger={
                <Button type="button" className="min-h-10 gap-2">
                  <Plus className="size-4" aria-hidden="true" />
                  Add website
                </Button>
              }
            />
          )}
        </div>
      </header>

      {query.isError ? (
        <section className="flex min-h-72 flex-col items-center justify-center rounded-panel border border-border bg-card p-6 text-center">
          <AlertCircle className="size-8 text-destructive" aria-hidden="true" />

          <h2 className="mt-4 text-lg font-bold">Unable to load websites</h2>

          <p
            role="alert"
            className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground"
          >
            {getApiErrorMessage(query.error)}
          </p>

          {unauthorized ? (
            <a
              href="/login"
              className="mt-5 text-sm font-semibold text-primary hover:underline"
            >
              Sign in again
            </a>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void query.refetch();
              }}
              className="mt-5"
            >
              Try again
            </Button>
          )}
        </section>
      ) : query.isPending ? (
        <>
          {query.fetchStatus === "paused" && (
            <p role="status" className="text-sm text-muted-foreground">
              Waiting for a network connection.
            </p>
          )}

          <WebsiteSkeletons />
        </>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-panel border border-border bg-border sm:grid-cols-3">
            {summary.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 bg-card p-5"
              >
                <div>
                  <dt className="text-xs font-semibold text-muted-foreground">
                    {item.label}
                  </dt>

                  <dd className="mt-2 text-3xl font-extrabold tracking-[-0.04em] tabular-nums">
                    {item.value}
                  </dd>
                </div>

                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg bg-subtle",
                    item.className,
                  )}
                >
                  <item.icon className="size-5" aria-hidden="true" />
                </div>
              </div>
            ))}
          </dl>

          {sites.length === 0 ? (
            <section className="flex min-h-80 flex-col items-center justify-center rounded-panel border border-dashed border-border bg-card px-6 py-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-xl bg-accent text-primary">
                <Globe className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-xl font-bold">
                Your workspace is empty
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Websites you register will appear here, ready for tracking and
                analytics.
              </p>
              <SiteActionDialog
                action="create"
                onSaved={clearFilters}
                trigger={
                  <Button type="button" className="mt-6 min-h-11 gap-2">
                    <Plus className="size-4" aria-hidden="true" />
                    Add your first website
                  </Button>
                }
              />
            </section>
          ) : (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />

                  <Input
                    type="search"
                    aria-label="Search websites"
                    placeholder="Search websites..."
                    value={search}
                    maxLength={200}
                    onChange={(event) => setSearch(event.target.value)}
                    className="min-h-11 bg-card pl-9"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter websites by status"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-subtle p-1"
                >
                  {filters.map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      aria-pressed={status === filter.value}
                      onClick={() => setStatus(filter.value)}
                      className={cn(
                        "min-h-9 rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                        status === filter.value
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              <p aria-live="polite" className="text-xs text-muted-foreground">
                Showing {visibleSites.length} of {sites.length} websites
              </p>

              {visibleSites.length === 0 ? (
                <div className="rounded-panel border border-dashed border-border bg-card p-10 text-center">
                  <Search
                    className="mx-auto size-7 text-muted-foreground"
                    aria-hidden="true"
                  />

                  <h2 className="mt-4 text-base font-bold">
                    No matching websites
                  </h2>

                  <p className="mt-2 text-sm text-muted-foreground">
                    Try a different search or status filter.
                  </p>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={clearFilters}
                    className="mt-5"
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleSites.map((site) => (
                    <SiteCard key={site.id} site={site} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
