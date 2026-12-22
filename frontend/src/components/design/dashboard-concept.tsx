import Link from "next/link";

import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ChartLine,
  ChevronRight,
  Clock,
  Code,
  Eye,
  FileText,
  Globe,
  LayoutDashboard,
  MousePointerClick,
  Settings,
} from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { cn } from "@/lib/utils";

const navigation = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        icon: LayoutDashboard,
        active: true,
      },
      {
        label: "Websites",
        icon: Globe,
      },
    ],
  },
  {
    label: "Analytics",
    items: [
      {
        label: "Traffic",
        icon: ChartLine,
      },
      {
        label: "Pages",
        icon: FileText,
      },
      {
        label: "Sources",
        icon: ArrowUpRight,
      },
      {
        label: "Events",
        icon: MousePointerClick,
      },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        label: "Installation",
        icon: Code,
      },
      {
        label: "Settings",
        icon: Settings,
      },
    ],
  },
];

const metrics = [
  {
    label: "Pageviews",
    value: "1,248",
    icon: Eye,
  },
  {
    label: "Sessions",
    value: "832",
    icon: MousePointerClick,
  },
  {
    label: "Engagement rate",
    value: "68.4%",
    icon: Activity,
  },
  {
    label: "Avg. observed duration",
    value: "2m 34s",
    icon: Clock,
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

const pages = [
  { name: "/", value: 488 },
  { name: "/projects", value: 306 },
  { name: "/about", value: 224 },
  { name: "/blog", value: 142 },
  { name: "/contact", value: 88 },
];

const sources = [
  { name: "google.com", value: 420 },
  { name: "github.com", value: 186 },
  { name: "linkedin.com", value: 112 },
  { name: "bing.com", value: 64 },
  { name: "reddit.com", value: 38 },
];

function Sidebar() {
  return (
    <aside className="hidden border-r border-border bg-card lg:flex lg:flex-col">
      <div className="px-6 py-6">
        <BrandLogo />
      </div>

      <div className="mx-4 mb-7 rounded-panel border border-border bg-background p-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
            <Globe className="size-4" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold">Personal workspace</p>
            <p className="mt-0.5 text-xs text-muted-foreground">example.com</p>
          </div>
        </div>
      </div>

      <div
        aria-label="Proposed dashboard navigation"
        className="flex-1 space-y-7 px-3"
      >
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
              {group.label}
            </p>

            <ul className="space-y-1">
              {group.items.map((item) => (
                <li
                  key={item.label}
                  className={cn(
                    "flex min-h-10 items-center gap-3 rounded-md px-3 text-[13px] font-semibold",
                    "text-muted-foreground",
                    "active" in item && item.active && "bg-accent text-primary",
                  )}
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />

                  {item.label}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-10 border-t border-border p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary">
            O
          </div>

          <div>
            <p className="text-sm font-bold">Workspace</p>
            <p className="text-xs text-muted-foreground">Design preview</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

function MetricGrid() {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-border bg-border md:grid-cols-4">
      {metrics.map((metric) => (
        <div key={metric.label} className="min-w-0 bg-card p-4 sm:p-5">
          <dt className="flex min-h-10 items-start justify-between gap-2">
            <span className="text-xs leading-relaxed font-semibold text-muted-foreground">
              {metric.label}
            </span>

            <metric.icon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </dt>

          <dd className="mt-2 text-2xl font-extrabold tracking-[-0.04em] tabular-nums sm:text-3xl">
            {metric.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TrafficChart() {
  const width = 720;
  const height = 180;
  const maximum = 300;

  const coordinates = traffic.map((point, index) => ({
    x: (index / (traffic.length - 1)) * width,
    y: height - (point.views / maximum) * height,
  }));

  const line = coordinates
    .map(({ x, y }, index) => {
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return (
    <section className="rounded-panel border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight">
            Traffic overview
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Daily pageviews across the selected period.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <span className="size-2 rounded-full bg-primary" />
          Pageviews
        </div>
      </header>

      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
          <div
            aria-hidden="true"
            className="flex h-52 flex-col justify-between text-right font-mono text-[10px] text-muted-foreground"
          >
            <span>300</span>
            <span>200</span>
            <span>100</span>
            <span>0</span>
          </div>

          <div className="min-w-0">
            <svg
              role="img"
              aria-label={`Illustrative daily pageviews: ${traffic
                .map((point) => `${point.day} ${point.views}`)
                .join(", ")}`}
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              className="block h-52 w-full overflow-visible"
            >
              {[0, 100, 200, 300].map((value) => {
                const y = height - (value / maximum) * height;

                return (
                  <line
                    key={value}
                    x1="0"
                    x2={width}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="4 4"
                    className="text-border"
                  />
                );
              })}

              <path
                d={area}
                fill="currentColor"
                className="text-primary opacity-[0.08]"
              />

              <path
                d={line}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="text-primary"
              />
            </svg>

            <div className="mt-4 flex justify-between font-mono text-[10px] text-muted-foreground">
              {traffic.map((point) => (
                <span key={point.day}>{point.day}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type RankedPanelProps = {
  title: string;
  description: string;
  column: string;
  valueLabel: string;
  items: {
    name: string;
    value: number;
  }[];
};

function RankedPanel({
  title,
  description,
  column,
  valueLabel,
  items,
}: RankedPanelProps) {
  const maximum = Math.max(1, ...items.map((item) => item.value));

  return (
    <section className="min-w-0 overflow-hidden rounded-panel border border-border bg-card">
      <header className="border-b border-border p-5">
        <h2 className="text-sm font-bold">{title}</h2>

        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </header>

      <div className="px-5 py-2">
        <table className="w-full table-fixed text-left">
          <thead>
            <tr className="border-b border-border text-[11px] text-muted-foreground">
              <th scope="col" className="py-3 font-medium">
                {column}
              </th>

              <th scope="col" className="w-28 py-3 text-right font-medium">
                {valueLabel}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.name}>
                <td className="py-3 pr-4">
                  <div className="relative min-w-0 overflow-hidden rounded-sm">
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 rounded-sm bg-accent"
                      style={{
                        width: `${(item.value / maximum) * 100}%`,
                      }}
                    />

                    <span className="relative block truncate px-2 py-1.5 text-xs font-semibold">
                      {item.name}
                    </span>
                  </div>
                </td>

                <td className="py-3 text-right font-mono text-xs font-medium tabular-nums">
                  {item.value.toLocaleString("en-US")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DashboardConcept() {
  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[224px_minmax(0,1fr)]">
      <Sidebar />

      <div className="min-w-0">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          <div className="hidden items-center gap-2 text-xs lg:flex">
            <span className="text-muted-foreground">Workspace</span>

            <ChevronRight
              className="size-3 text-muted-foreground"
              aria-hidden="true"
            />

            <span className="font-semibold">example.com</span>
          </div>

          <ThemeSwitcher />
        </header>

        <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 xl:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/design-preview"
              className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Design system
            </Link>

            <span className="rounded-full border border-border bg-card px-3 py-1.5 font-mono text-[10px] text-muted-foreground">
              DESIGN PREVIEW
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Globe className="size-3.5" aria-hidden="true" />
                example.com
              </p>

              <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.045em]">
                Overview
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Understand how people interact with your website.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-panel border border-border bg-card px-3 py-2.5">
              <CalendarDays
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />

              <div>
                <p className="text-xs font-bold">Last 7 days</p>
                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                  Dec 14 - 20, 2026
                </p>
              </div>
            </div>
          </div>

          <MetricGrid />

          <TrafficChart />

          <div className="grid gap-5 xl:grid-cols-2">
            <RankedPanel
              title="Popular pages"
              description="Your most viewed website pages."
              column="Page"
              valueLabel="Pageviews"
              items={pages}
            />

            <RankedPanel
              title="Traffic sources"
              description="External websites referring visitors to your site."
              column="Source"
              valueLabel="Pageviews"
              items={sources}
            />
          </div>

          <footer className="border-t border-border py-4 text-xs leading-relaxed text-muted-foreground">
            Illustrative data for visual evaluation. No live analytics are
            connected to this preview.
          </footer>
        </main>
      </div>
    </div>
  );
}
