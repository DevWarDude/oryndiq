import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { MarketingShell } from "@/features/marketing/components/marketing-shell";

export default function Home() {
  return (
    <MarketingShell>
      <section
        id="overview"
        className="mx-auto max-w-6xl scroll-mt-36 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
            <span
              className="size-2 rounded-full bg-primary"
              aria-hidden="true"
            />

            <span className="font-mono text-[11px] font-medium tracking-wide text-muted-foreground">
              WEBSITE ANALYTICS
            </span>
          </div>

          <h1 className="mt-8 text-4xl leading-[1.1] font-bold tracking-tight sm:text-6xl">
            Understand your traffic.
            <span className="mt-2 block text-primary">See what matters.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
            Track pageviews, sessions and meaningful interactions with a clear,
            privacy-conscious analytics workspace.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              Get started
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <Link
              href="/login"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-border bg-card px-6 text-sm font-semibold transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            >
              Log in
            </Link>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
