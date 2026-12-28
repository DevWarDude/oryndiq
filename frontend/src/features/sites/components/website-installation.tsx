"use client";

import { useState } from "react";
import Link from "next/link";

import { useQuery } from "@tanstack/react-query";

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Code,
  Copy,
  Globe,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { getApiErrorMessage } from "@/lib/api/client";

import { useCurrentUser } from "@/features/auth/components/session-gate";

import { privateQueryKey } from "@/features/auth/session";

import type { Site } from "../api";

import {
  buildTrackingCode,
  recentTrackingRange,
  getTrackingActivity,
} from "../installation";

import { useWebsiteSelection } from "./website-selection-provider";

const frameworks = [
  {
    value: "html",
    label: "HTML",
    description:
      "Paste this script inside the <head> of every page you want to track.",
  },
  {
    value: "react",
    label: "React",
    description:
      "For a client-rendered React application, add this script to the head of your HTML entry file, such as index.html.",
  },
  {
    value: "nextjs",
    label: "Next.js",
    description:
      "Import Script from next/script and render this component once inside your root layout.",
  },
] as const;

type Framework = (typeof frameworks)[number]["value"];

function InstallationForSite({ site }: { site: Site }) {
  const user = useCurrentUser();

  const [framework, setFramework] = useState<Framework>("html");

  const trackingCode = buildTrackingCode(
    process.env.NEXT_PUBLIC_ORYNDIQ_TRACKER_ORIGIN,
    site.publicTrackingId,
  );

  const range = recentTrackingRange();

  const activity = useQuery({
    queryKey: privateQueryKey(
      user.id,
      "tracking-activity",
      site.id,
      range.from,
      range.to,
    ),
    queryFn: ({ signal }) => getTrackingActivity(site.id, range, signal),
    staleTime: 0,
  });

  const selectedFramework = frameworks.find(
    (item) => item.value === framework,
  )!;

  const snippet =
    framework === "nextjs" ? trackingCode?.nextjs : trackingCode?.html;

  async function copyCode(value: string) {
    try {
      await navigator.clipboard.writeText(value);

      toast.success("Copied to clipboard.");
    } catch {
      toast.error(
        "Unable to copy automatically. Select and copy the code manually.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-panel border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <Globe className="size-5" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-lg font-bold">{site.name}</h2>

              <p className="mt-1 break-all text-sm text-muted-foreground">
                {site.domain}
              </p>
            </div>
          </div>

          <span
            className={cn(
              "rounded-full border border-border px-3 py-1.5 text-xs font-semibold",
              site.isActive ? "text-success" : "text-muted-foreground",
            )}
          >
            {site.isActive ? "Collection enabled" : "Collection paused"}
          </span>
        </div>

        {!site.isActive && (
          <p className="mt-4 rounded-lg bg-subtle p-3 text-sm leading-6 text-muted-foreground">
            This website is paused. Resume tracking from website management
            before sending new events.
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-panel border border-border bg-card">
        <div className="border-b border-border p-5 sm:p-6">
          <p className="font-mono text-[11px] font-medium tracking-widest text-primary uppercase">
            Step 01
          </p>

          <h2 className="mt-2 text-xl font-bold tracking-tight">
            Install your tracking script
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Choose your website framework and copy the generated installation
            code.
          </p>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div
            role="group"
            aria-label="Website framework"
            className="flex flex-wrap gap-1 rounded-lg border border-border bg-subtle p-1"
          >
            {frameworks.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={framework === item.value}
                onClick={() => setFramework(item.value)}
                className={cn(
                  "min-h-10 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                  framework === item.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="text-sm leading-6 text-muted-foreground">
            {selectedFramework.description}
          </p>

          {framework === "nextjs" && (
            <code className="block overflow-x-auto rounded-lg border border-border bg-subtle p-3 font-mono text-xs">
              import Script from &quot;next/script&quot;;
            </code>
          )}

          {snippet ? (
            <>
              <div className="overflow-hidden rounded-xl border border-border bg-subtle">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <Code className="size-4" aria-hidden="true" />
                    Tracking snippet
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyCode(snippet)}
                    className="gap-2"
                  >
                    <Copy className="size-3.5" aria-hidden="true" />
                    Copy code
                  </Button>
                </div>

                <pre className="overflow-x-auto p-5 font-mono text-xs leading-7 text-foreground sm:text-sm">
                  <code>{snippet}</code>
                </pre>
              </div>

              {trackingCode?.isLocal && (
                <div className="flex items-start gap-3 rounded-lg border border-border bg-accent p-4">
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />

                  <p className="text-xs leading-6 text-muted-foreground">
                    Development mode: this script connects to your local Oryndiq
                    backend. Use it on a local test website, not a publicly
                    deployed website.
                  </p>
                </div>
              )}
            </>
          ) : (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
            >
              The public tracker URL is missing or invalid. Check the frontend
              environment configuration.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted-foreground">
                Public tracking ID
              </p>

              <p className="mt-2 break-all font-mono text-xs">
                {site.publicTrackingId}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyCode(site.publicTrackingId)}
              className="gap-2"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              Copy ID
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-panel border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-widest text-primary uppercase">
              Step 02
            </p>

            <h2 className="mt-2 text-xl font-bold tracking-tight">
              Verify tracking activity
            </h2>

            <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
              Visit your website after installing the script, then check whether
              Oryndiq has received events.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={activity.isFetching}
            onClick={() => {
              void activity.refetch();
            }}
            className="gap-2"
          >
            <RefreshCw
              className={cn(
                "size-4",
                activity.isFetching && "motion-safe:animate-spin",
              )}
              aria-hidden="true"
            />
            Check activity
          </Button>
        </div>

        <div
          role="status"
          className="mt-6 flex items-start gap-4 rounded-xl border border-border bg-subtle p-5"
        >
          {activity.isPending ? (
            <p className="text-sm text-muted-foreground">
              {activity.fetchStatus === "paused"
                ? "Waiting for a network connection."
                : "Checking received events..."}
            </p>
          ) : activity.isError ? (
            <div>
              <p className="font-semibold text-destructive">
                Unable to verify activity
              </p>

              <p className="mt-2 text-sm text-muted-foreground">
                {getApiErrorMessage(activity.error)}
              </p>
            </div>
          ) : (
            <>
              {activity.data.totalEvents > 0 ? (
                <CheckCircle2
                  className="size-6 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <Activity
                  className="size-6 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}

              <div>
                <p className="font-bold">
                  {activity.data.totalEvents > 0
                    ? "Tracking activity detected"
                    : "No recent events detected"}
                </p>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {activity.data.totalEvents.toLocaleString("en-GB")} events
                  recorded during the last 30 UTC calendar days, including
                  today.
                </p>

                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  Recorded activity does not guarantee that the tracker is
                  currently installed or sending events.
                </p>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export function WebsiteInstallation() {
  const { sites, selectedSite, status, error, selectSite, retry } =
    useWebsiteSelection();

  return (
    <div className="mx-auto max-w-[1120px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 xl:px-8">
      <header>
        <p className="font-mono text-[11px] font-medium tracking-widest text-primary uppercase">
          Website setup
        </p>

        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.045em]">
          Installation
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Connect your website and start collecting meaningful analytics.
        </p>
      </header>

      {status === "pending" ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your websites...
        </p>
      ) : status === "error" ? (
        <section className="rounded-panel border border-border bg-card p-6">
          <p role="alert" className="text-sm text-destructive">
            {getApiErrorMessage(error)}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={retry}
            className="mt-4"
          >
            Try again
          </Button>
        </section>
      ) : (
        <>
          {sites.length > 0 && (
            <div className="max-w-sm">
              <label
                htmlFor="installation-website"
                className="text-xs font-semibold text-muted-foreground"
              >
                Website
              </label>

              <select
                id="installation-website"
                value={selectedSite?.id ?? ""}
                onChange={(event) => selectSite(event.target.value || null)}
                className="mt-2 block min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring"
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
          )}

          {selectedSite ? (
            <InstallationForSite key={selectedSite.id} site={selectedSite} />
          ) : (
            <section className="flex min-h-72 flex-col items-center justify-center rounded-panel border border-dashed border-border bg-card p-8 text-center">
              <Code className="size-8 text-primary" aria-hidden="true" />

              <h2 className="mt-4 text-lg font-bold">
                Select a website to get started
              </h2>

              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                Your installation script is unique to each registered website.
              </p>

              <Link
                href="/dashboard/websites"
                className="mt-5 text-sm font-semibold text-primary hover:underline"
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
