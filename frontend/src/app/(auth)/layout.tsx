import type { ReactNode } from "react";

import { Activity, ArrowUpRight, ChartLine, Globe } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-10">
        <BrandLogo />
        <ThemeSwitcher />
      </header>

      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.94fr)]">
        <div className="relative isolate flex min-w-0 flex-col">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 50% 18%, var(--accent), transparent 65%)",
            }}
          />

          <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 sm:py-14">
            <div className="w-full max-w-[460px] rounded-2xl border border-border bg-card p-6 shadow-[0_18px_60px_-36px_rgba(15,23,42,0.28)] sm:p-9 dark:shadow-none">
              {children}
            </div>
          </main>

          <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
            Oryndiq · Clarity in every visit.
          </footer>
        </div>

        <aside className="relative m-3 ml-0 hidden overflow-hidden rounded-2xl border border-border bg-subtle lg:flex lg:flex-col lg:justify-center lg:p-8 xl:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />

          <div className="relative mx-auto w-full max-w-lg">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-primary">
              <Activity className="size-4" aria-hidden="true" />
              Website analytics
            </div>

            <h2 className="text-4xl leading-[1.1] font-extrabold tracking-[-0.055em] xl:text-5xl">
              Make every visit
              <span className="block text-primary">mean something.</span>
            </h2>

            <p className="mt-5 max-w-sm text-sm leading-7 text-muted-foreground">
              Understand how people discover and interact with your website.
              Focus on the insights that matter.
            </p>

            <div
              aria-hidden="true"
              className="mt-9 rounded-xl border border-border bg-card p-5 shadow-sm xl:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Traffic overview</p>

                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    ILLUSTRATIVE VIEW
                  </p>
                </div>

                <div className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                  <ArrowUpRight className="size-5" />
                </div>
              </div>

              <svg
                viewBox="0 0 400 150"
                className="mt-6 h-auto w-full text-primary"
                fill="none"
              >
                <path
                  d="M0 25H400 M0 65H400 M0 105H400 M0 145H400"
                  stroke="currentColor"
                  strokeOpacity=".13"
                  strokeDasharray="4 5"
                />

                <path
                  d="M0 124L45 100L90 110L135 75L180 92L225 44L270 60L315 24L360 38L400 10V150H0Z"
                  fill="currentColor"
                  fillOpacity=".08"
                />

                <path
                  d="M0 124L45 100L90 110L135 75L180 92L225 44L270 60L315 24L360 38L400 10"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="mt-4 flex justify-between font-mono text-[10px] text-muted-foreground">
                <span>MON</span>
                <span>WED</span>
                <span>FRI</span>
                <span>SUN</span>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card p-4">
                <Globe className="size-5 text-primary" />

                <p className="mt-3 text-sm font-bold">Traffic sources</p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Know where visits originate.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4">
                <ChartLine className="size-5 text-primary" />

                <p className="mt-3 text-sm font-bold">Engagement</p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Understand user interactions.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
