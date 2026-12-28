"use client";

import Link from "next/link";

import {
  Activity,
  AlertCircle,
  Globe,
  LoaderCircle,
  PauseCircle,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { getApiErrorMessage } from "@/lib/api/client";

import { LogoutButton } from "@/features/auth/components/logout-button";

import { useWebsiteSelection } from "./website-selection-provider";

import { AnalyticsDateControls } from "@/features/analytics/components/analytics-date-controls";

import { AnalyticsOverview } from "@/features/analytics/components/analytics-overview";

export function WebsiteOverview() {
  const { sites, selectedSite, status, error, selectSite, retry } =
    useWebsiteSelection();

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 xl:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-success">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Authenticated workspace
          </p>

          <h1 className="mt-2 break-words text-3xl font-extrabold tracking-[-0.045em]">
            Overview
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Manage and explore your website analytics.
          </p>
        </div>

        <LogoutButton />
      </header>

      {status === "pending" ? (
        <section
          role="status"
          className="flex min-h-72 flex-col items-center justify-center rounded-panel border border-border bg-card p-6"
        >
          <LoaderCircle
            className="size-6 text-primary motion-safe:animate-spin"
            aria-hidden="true"
          />

          <p className="mt-4 text-sm text-muted-foreground">
            Loading your websites...
          </p>
        </section>
      ) : status === "error" ? (
        <section className="flex min-h-72 flex-col items-center justify-center rounded-panel border border-border bg-card p-6 text-center">
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />

          <h2 className="mt-4 font-bold">Unable to load your websites</h2>

          <p
            role="alert"
            className="mt-2 max-w-sm text-sm text-muted-foreground"
          >
            {getApiErrorMessage(error)}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={retry}
            className="mt-5"
          >
            Try again
          </Button>
        </section>
      ) : (
        <>
          {sites.length > 0 && (
            <section className="flex flex-wrap items-end justify-between gap-4 rounded-panel border border-border bg-card p-5">
              <div className="w-full min-w-0 sm:max-w-sm">
                <label
                  htmlFor="dashboard-website"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Current website
                </label>

                <select
                  id="dashboard-website"
                  value={selectedSite?.id ?? ""}
                  onChange={(event) => selectSite(event.target.value || null)}
                  className="mt-2 block min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select a website</option>

                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name}
                      {!site.isActive ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href="/dashboard/websites"
                className="inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold transition-colors hover:bg-accent"
              >
                Manage websites
              </Link>
            </section>
          )}

          {selectedSite ? (
            <>
              <section className="rounded-panel border border-border bg-card p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                      <Globe className="size-6" aria-hidden="true" />
                    </div>

                    <div className="min-w-0">
                      <h2 className="break-words text-xl font-bold tracking-tight">
                        {selectedSite.name}
                      </h2>

                      <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                        {selectedSite.domain}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-semibold",
                      selectedSite.isActive
                        ? "text-success"
                        : "text-muted-foreground",
                    )}
                  >
                    {selectedSite.isActive ? (
                      <Activity className="size-3.5" aria-hidden="true" />
                    ) : (
                      <PauseCircle className="size-3.5" aria-hidden="true" />
                    )}

                    {selectedSite.isActive
                      ? "Collection enabled"
                      : "Collection paused"}
                  </span>
                </div>
              </section>

              <AnalyticsDateControls />

              <AnalyticsOverview
                siteId={selectedSite.id}
                emptyState={
                  <section className="flex min-h-72 flex-col items-center justify-center rounded-panel border border-dashed border-border bg-card px-6 py-12 text-center">
                    <div className="flex size-14 items-center justify-center rounded-xl bg-accent text-primary">
                      <Activity className="size-6" aria-hidden="true" />
                    </div>

                    <h2 className="mt-5 text-xl font-bold">
                      No recorded activity
                    </h2>

                    <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                      Install the Oryndiq tracker on your website to start
                      collecting analytics.
                    </p>

                    <Link
                      href="/dashboard/installation"
                      className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
                    >
                      Install tracking script
                    </Link>
                  </section>
                }
              />
            </>
          ) : (
            <section className="flex min-h-80 flex-col items-center justify-center rounded-panel border border-dashed border-border bg-card px-6 py-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-xl bg-accent text-primary">
                <Globe className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-xl font-bold">
                {sites.length === 0
                  ? "Connect your first website"
                  : "Select a website"}
              </h2>

              <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
                {sites.length === 0
                  ? "Register a website to start setting up your analytics workspace."
                  : "Choose one of your registered websites to open its workspace."}
              </p>

              <Link
                href="/dashboard/websites"
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
              >
                Manage websites
              </Link>
            </section>
          )}
        </>
      )}
    </div>
  );
}
