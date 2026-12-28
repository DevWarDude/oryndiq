import { Activity, BarChart3, Code2, Globe } from "lucide-react";

const metrics = [
  { label: "Pageviews", value: "1,284" },
  { label: "Sessions", value: "642" },
  { label: "Custom events", value: "96" },
  { label: "Total events", value: "1,380" },
];

const pages = [
  { path: "/", views: "650", width: 100 },
  { path: "/projects", views: "320", width: 49 },
  { path: "/about", views: "150", width: 23 },
  { path: "/contact", views: "100", width: 15 },
];

export function ProductPreview() {
  return (
    <figure
      id="product-preview"
      className="mx-auto max-w-6xl scroll-mt-6 lg:scroll-mt-28"
    >
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/10 dark:shadow-black/30">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5" aria-hidden="true">
              <span className="size-2 rounded-full bg-muted-foreground/30" />
              <span className="size-2 rounded-full bg-muted-foreground/30" />
              <span className="size-2 rounded-full bg-muted-foreground/30" />
            </div>

            <span className="font-mono text-xs text-muted-foreground">
              Oryndiq / Overview
            </span>
          </div>

          <span className="rounded-md border border-border bg-subtle px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
            SAMPLE DATA
          </span>
        </div>

        <div className="grid min-w-0 lg:grid-cols-[175px_minmax(0,1fr)]">
          <aside
            aria-hidden="true"
            className="hidden border-r border-border bg-subtle/30 p-4 lg:block"
          >
            <p className="mb-8 text-lg font-bold tracking-tight">
              oryndiq<span className="text-primary">.</span>
            </p>

            <p className="mb-3 font-mono text-[10px] text-muted-foreground">
              WORKSPACE
            </p>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-3 font-semibold text-primary">
                <BarChart3 className="size-4" />
                Overview
              </div>

              <div className="flex items-center gap-2 px-3 py-3 text-muted-foreground">
                <Globe className="size-4" />
                Websites
              </div>

              <div className="flex items-center gap-2 px-3 py-3 text-muted-foreground">
                <Code2 className="size-4" />
                Installation
              </div>
            </div>
          </aside>

          <div className="min-w-0 bg-background p-4 sm:p-6 lg:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] text-muted-foreground">example.com</p>

                <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                  Analytics overview
                </h2>
              </div>

              <span className="rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                Last 7 days
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="min-w-0 rounded-lg border border-border bg-card p-4"
                >
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {metric.label}
                  </p>

                  <p className="mt-3 font-mono text-xl font-semibold tracking-tight sm:text-2xl">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Activity
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />

                  <h3 className="text-sm font-semibold">Traffic overview</h3>
                </div>

                <p className="mt-5 font-mono text-2xl font-semibold">1,284</p>

                <p className="mt-1 text-[11px] text-muted-foreground">
                  Pageviews
                </p>

                <svg
                  viewBox="0 0 640 200"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Illustrative seven-day pageview trend"
                  className="mt-6 h-36 w-full overflow-visible text-primary sm:h-44"
                >
                  {[30, 80, 130, 180].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="640"
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.15"
                      strokeDasharray="5 5"
                    />
                  ))}

                  <path
                    d="M 10 120 L 113 90 L 216 103 L 320 70 L 423 96 L 526 84 L 630 55 L 630 180 L 10 180 Z"
                    fill="currentColor"
                    fillOpacity="0.09"
                  />

                  <path
                    d="M 10 120 L 113 90 L 216 103 L 320 70 L 423 96 L 526 84 L 630 55"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
                  <span>Mon</span>
                  <span>Wed</span>
                  <span>Fri</span>
                  <span>Sun</span>
                </div>
              </div>

              <div className="min-w-0 rounded-lg border border-border bg-card p-5">
                <h3 className="text-sm font-semibold">Top pages</h3>

                <p className="mt-1 text-[11px] text-muted-foreground">
                  Most visited pages
                </p>

                <div className="mt-6 space-y-5">
                  {pages.map((page) => (
                    <div key={page.path}>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="truncate">{page.path}</span>

                        <span className="font-mono">{page.views}</span>
                      </div>

                      <div
                        aria-hidden="true"
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle"
                      >
                        <div
                          style={{ width: `${page.width}%` }}
                          className="h-full rounded-full bg-primary/70"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <figcaption className="mt-5 text-center font-mono text-[11px] text-muted-foreground">
        Product illustration — sample analytics, not live customer data.
      </figcaption>
    </figure>
  );
}
