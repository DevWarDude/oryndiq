import type { ReactNode } from "react";

import { Activity, ChartLine, Globe } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-10">
          <BrandLogo />

          <ThemeSwitcher />
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>

        <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
          Oryndiq · Clarity in every visit.
        </footer>
      </div>

      <aside className="relative hidden flex-col justify-center overflow-hidden border-l border-border bg-subtle p-12 lg:flex xl:p-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <div className="relative mx-auto w-full max-w-lg">
          <div className="mb-10 flex size-14 items-center justify-center rounded-xl border border-border bg-card text-primary">
            <Activity className="size-7" />
          </div>

          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-primary">
            Analytics, with clarity
          </p>

          <h2 className="mt-5 text-4xl leading-tight font-extrabold tracking-[-0.05em] xl:text-5xl">
            Understand your traffic.
            <span className="mt-2 block text-muted-foreground">
              Make better decisions.
            </span>
          </h2>

          <p className="mt-6 max-w-md text-sm leading-7 text-muted-foreground">
            A considered approach to website analytics. Explore meaningful data
            without unnecessary complexity.
          </p>

          <div
            aria-hidden="true"
            className="my-10 rounded-panel border border-border bg-card p-6"
          >
            <svg
              viewBox="0 0 400 120"
              className="h-auto w-full text-primary"
              fill="none"
            >
              <path
                d="M0 105H400 M0 65H400 M0 25H400"
                stroke="currentColor"
                strokeOpacity=".12"
                strokeDasharray="4 6"
              />

              <path
                d="M0 99L55 82L110 91L165 54L220 65L280 30L335 44L400 12V120H0Z"
                fill="currentColor"
                fillOpacity=".07"
              />

              <path
                d="M0 99L55 82L110 91L165 54L220 65L280 30L335 44L400 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 text-sm font-medium">
              <Globe className="size-4 text-primary" />
              Understand your website visitors
            </div>

            <div className="flex items-center gap-3 text-sm font-medium">
              <ChartLine className="size-4 text-primary" />
              Explore traffic and engagement trends
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
