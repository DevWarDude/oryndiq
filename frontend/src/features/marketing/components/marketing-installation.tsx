import Link from "next/link";

import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Globe,
  Activity,
  Terminal,
  Check,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Add your website",
    description:
      "Create an account and register the website you want to understand.",
    icon: Globe,
  },
  {
    number: "02",
    title: "Install the tracker",
    description:
      "Copy your website-specific tracking snippet and add it to your website.",
    icon: Code2,
  },
  {
    number: "03",
    title: "Explore your analytics",
    description:
      "Visit your website, verify tracking activity and explore your recorded metrics.",
    icon: Activity,
  },
];

const benefits = [
  "Automatic pageview tracking",
  "Single-page application navigation",
  "Custom event tracking",
  "Website-specific tracking identifiers",
];

const scriptExample = `<script
  src="https://analytics.example.com/tracker.js"
  data-site="YOUR_PUBLIC_TRACKING_ID"
  defer
></script>`;

const eventExample = 'window.oryndiq?.track("signup_completed");';

export function MarketingInstallation() {
  return (
    <section
      id="installation"
      className="scroll-mt-6 lg:scroll-mt-28 border-y border-border bg-subtle/30 px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-widest text-primary">
            03 / GETTING STARTED
          </p>

          <h2 className="mt-5 text-3xl leading-tight font-extrabold tracking-[-0.04em] sm:text-5xl">
            Simple to install.
            <span className="block text-muted-foreground">
              Powerful to explore.
            </span>
          </h2>

          <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground">
            Start collecting meaningful analytics with a lightweight tracking
            script and a few simple steps.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <article
                key={step.number}
                className="min-w-0 rounded-2xl border border-border bg-card p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>

                  <span className="font-mono text-xs text-muted-foreground">
                    STEP {step.number}
                  </span>
                </div>

                <h3 className="mt-6 text-lg font-bold tracking-tight">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {step.description}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-12 grid min-w-0 items-center gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Built with developers in mind.
            </h3>

            <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">
              Add the tracker to your website and capture meaningful
              interactions using the JavaScript API. Your installation workspace
              provides the correct snippet for your registered website.
            </p>

            <ul className="mt-7 space-y-4">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-3 text-sm">
                  <Check
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {benefit}
                </li>
              ))}
            </ul>

            <Link
              href="/dashboard/installation"
              className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
            >
              Explore installation
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <Terminal className="size-4 text-primary" aria-hidden="true" />

                <span className="font-mono text-xs text-muted-foreground">
                  Website integration
                </span>
              </div>

              <span className="rounded-md border border-border bg-subtle px-2 py-1 font-mono text-[10px] text-muted-foreground">
                EXAMPLE
              </span>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              <div>
                <p className="mb-3 text-xs font-semibold">
                  01. Install the tracking script
                </p>

                <pre
                  tabIndex={0}
                  aria-label="Example HTML tracking script"
                  className="overflow-x-auto rounded-lg border border-border bg-subtle/50 p-4 font-mono text-xs leading-7 text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <code>{scriptExample}</code>
                </pre>
              </div>

              <div>
                <p className="mb-3 text-xs font-semibold">
                  02. Record a custom event
                </p>

                <pre
                  tabIndex={0}
                  aria-label="Example JavaScript custom event"
                  className="overflow-x-auto rounded-lg border border-border bg-subtle/50 p-4 font-mono text-xs leading-7 text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <code>{eventExample}</code>
                </pre>
              </div>

              <p className="text-xs leading-6 text-muted-foreground">
                Illustrative code only. Use the tracker URL and public tracking
                ID provided in your installation workspace. Run custom event
                code after the tracker has loaded.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MarketingCTA() {
  return (
    <section className="px-5 py-20 sm:px-8 sm:py-28">
      <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl border border-border bg-card px-6 py-16 text-center sm:px-12 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--oryndiq-accent-soft),transparent_75%)]"
        />

        <div className="mx-auto flex size-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
          <Activity className="size-6" aria-hidden="true" />
        </div>

        <p className="mt-7 font-mono text-xs tracking-widest text-primary">
          YOUR TRAFFIC. YOUR INSIGHTS.
        </p>

        <h2 className="mx-auto mt-5 max-w-3xl text-3xl leading-tight font-extrabold tracking-[-0.045em] sm:text-5xl">
          Better decisions begin
          <span className="block text-primary">with better insights.</span>
        </h2>

        <p className="mx-auto mt-6 max-w-lg text-base leading-8 text-muted-foreground">
          Get a clearer understanding of your website with analytics designed
          around what matters.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex min-h-13 items-center justify-center gap-3 rounded-lg bg-primary px-7 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Get started
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>

          <Link
            href="/login"
            className="inline-flex min-h-13 items-center justify-center rounded-lg border border-border bg-card px-7 text-sm font-semibold transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Log in
          </Link>
        </div>
      </div>
    </section>
  );
}
