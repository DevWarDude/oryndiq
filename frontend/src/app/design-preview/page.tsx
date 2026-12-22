import { InteractionsPreview } from "@/components/design/interactions-preview";
import { ControlsPreview } from "@/components/design/controls-preview";
import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

export const metadata: Metadata = {
  title: "Design Preview",
  robots: {
    index: false,
    follow: false,
  },
};

const metrics = [
  {
    label: "Pageviews",
    value: "1,248",
  },
  {
    label: "Sessions",
    value: "832",
  },
  {
    label: "Engagement rate",
    value: "68.4%",
  },
  {
    label: "Avg. observed duration",
    value: "2m 34s",
  },
];

const traffic = [
  { day: "Mon", views: 126 },
  { day: "Tue", views: 174 },
  { day: "Wed", views: 151 },
  { day: "Thu", views: 236 },
  { day: "Fri", views: 168 },
  { day: "Sat", views: 204 },
  { day: "Sun", views: 189 },
];

const sources = [
  { name: "google.com", views: "420" },
  { name: "github.com", views: "186" },
  { name: "linkedin.com", views: "112" },
];

function DashboardPreview({ theme }: { theme: "light" | "dark" }) {
  return (
    <section
      data-theme={theme}
      className="min-w-0 overflow-hidden rounded-panel border border-line bg-canvas text-ink"
      aria-label={`${theme} theme preview`}
    >
      <header className="flex items-center justify-between border-b border-line bg-surface px-5 py-4">
        <BrandLogo />

        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {theme} mode
        </span>
      </header>

      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              example.com
            </p>

            <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
          </div>

          <span className="rounded-panel border border-line bg-surface px-3 py-2 text-xs font-semibold">
            Last 7 days
          </span>
        </div>

        <dl className="grid grid-cols-2 overflow-hidden rounded-panel border border-line bg-line gap-px">
          {metrics.map((metric) => (
            <div key={metric.label} className="min-w-0 bg-surface p-4">
              <dt className="text-xs font-medium leading-relaxed text-muted-foreground">
                {metric.label}
              </dt>

              <dd className="mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="rounded-panel border border-line bg-surface p-4 sm:p-5">
          <div className="mb-6">
            <h3 className="text-sm font-bold">Traffic overview</h3>

            <p className="mt-1 text-xs text-muted-foreground">
              Daily pageviews
            </p>
          </div>

          <ul className="grid grid-cols-7 gap-2 sm:gap-3">
            {traffic.map((day) => (
              <li key={day.day} className="min-w-0 text-center">
                <span className="font-mono text-[10px] text-muted-foreground">
                  {day.views}
                </span>

                <div
                  className="mt-2 flex h-28 items-end justify-center"
                  aria-hidden="true"
                >
                  <div
                    className="w-full max-w-9 rounded-t-sm bg-primary"
                    style={{
                      height: `${(day.views / 250) * 100}%`,
                    }}
                  />
                </div>

                <span className="mt-3 block text-[10px] font-medium text-muted-foreground">
                  {day.day}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-panel border border-line bg-surface p-4 sm:p-5">
          <h3 className="mb-4 text-sm font-bold">Traffic sources</h3>

          <div className="mb-2 flex justify-between text-xs text-muted-foreground">
            <span>Source</span>
            <span>Referred pageviews</span>
          </div>

          <ul className="divide-y divide-line">
            {sources.map((source) => (
              <li
                key={source.name}
                className="flex items-center justify-between gap-3 py-3"
              >
                <span className="truncate text-sm font-medium">
                  {source.name}
                </span>

                <span className="font-mono text-xs tabular-nums">
                  {source.views}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default function DesignPreviewPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="mb-10">
        <div className="mb-8 flex justify-end">
          <ThemeSwitcher />
        </div>
        <p className="mb-4 font-mono text-xs uppercase tracking-widest text-primary">
          Oryndiq / Design study 01
        </p>

        <h1 className="max-w-3xl text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
          Clarity in every visit.
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
          A quieter, more considered approach to website analytics. Built around
          clarity, precision and meaningful data.
        </p>

        <p className="mt-5 font-mono text-xs text-muted-foreground">
          Manrope + IBM Plex Mono · Illustrative data
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardPreview theme="light" />
        <DashboardPreview theme="dark" />
      </div>
      <ControlsPreview />
      <InteractionsPreview />
    </main>
  );
}
