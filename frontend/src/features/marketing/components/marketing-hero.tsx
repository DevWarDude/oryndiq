import Link from "next/link";

import { ArrowDownRight, ArrowRight, Check } from "lucide-react";

import { ProductPreview } from "./product-preview";

const highlights = [
  "Lightweight tracking",
  "Meaningful analytics",
  "Privacy-conscious design",
];

export function MarketingHero() {
  return (
    <section
      id="overview"
      className="relative isolate scroll-mt-6 lg:scroll-mt-28 px-5 pt-20 pb-20 sm:px-8 sm:pt-28 sm:pb-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] bg-[radial-gradient(ellipse_at_top,var(--oryndiq-accent-soft),transparent_70%)]"
      />

      <div className="mx-auto max-w-4xl text-center">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 shadow-sm">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />

          <span className="font-mono text-[10px] font-medium tracking-wider text-muted-foreground sm:text-[11px]">
            WEBSITE ANALYTICS, SIMPLIFIED
          </span>
        </div>

        <h1 className="mt-8 text-[clamp(2.5rem,6vw,5.25rem)] leading-[1.08] font-extrabold tracking-[-0.055em]">
          Understand your traffic.
          <span className="mt-2 block text-primary">See what matters.</span>
        </h1>

        <p className="mx-auto mt-7 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
          Pageviews, sessions, traffic sources and meaningful interactions.
          Everything you need to understand your website, in one clear analytics
          workspace.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex min-h-13 items-center justify-center gap-3 rounded-lg bg-primary px-7 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Get started
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>

          <a
            href="#product-preview"
            className="inline-flex min-h-13 items-center justify-center gap-3 rounded-lg border border-border bg-card px-7 text-sm font-semibold transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Explore the product
            <ArrowDownRight className="size-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {highlights.map((highlight) => (
            <div
              key={highlight}
              className="flex items-center gap-2 text-xs text-muted-foreground"
            >
              <Check className="size-3.5 text-primary" aria-hidden="true" />

              {highlight}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-16 sm:mt-20">
        <ProductPreview />
      </div>
    </section>
  );
}
