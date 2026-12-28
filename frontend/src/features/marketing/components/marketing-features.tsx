import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  Globe,
  Layers,
  ShieldCheck,
  Zap,
  type LucideIcon,
} from "lucide-react";

type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
  details: string[];
  wide?: boolean;
};

const features: Feature[] = [
  {
    title: "See the bigger picture.",
    description:
      "Understand how your website performs with interactive traffic charts, meaningful metrics and flexible reporting periods.",
    icon: Activity,
    details: ["Pageviews", "Sessions", "Traffic trends"],
    wide: true,
  },
  {
    title: "Know what gets attention.",
    description:
      "Discover your most visited pages and understand which content attracts activity.",
    icon: BarChart3,
    details: ["Top pages", "Page performance"],
  },
  {
    title: "Find your traffic sources.",
    description:
      "Discover which external websites are referring visitors to your website.",
    icon: Globe,
    details: ["Referral domains"],
  },
  {
    title: "Measure interactions.",
    description:
      "Track custom events that matter to your product, from button clicks to completed actions.",
    icon: Zap,
    details: ["Custom events", "Occurrences"],
  },
  {
    title: "Understand engagement.",
    description:
      "Explore engaged sessions and observed activity duration beyond simple pageview counts.",
    icon: Clock,
    details: ["Engagement rate", "Session activity"],
  },
  {
    title: "Every website. One workspace.",
    description:
      "Manage multiple websites, switch between their analytics and control tracking independently from a single account.",
    icon: Layers,
    details: ["Website switching", "Tracking controls", "Separate reports"],
    wide: true,
  },
];

export function MarketingFeatures() {
  return (
    <section
      id="features"
      className="scroll-mt-6 lg:scroll-mt-28 border-y border-border bg-subtle/30 px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-widest text-primary">
            01 / THE WORKSPACE
          </p>

          <h2 className="mt-5 text-3xl leading-tight font-extrabold tracking-[-0.04em] sm:text-5xl">
            Everything that matters.
            <span className="block text-muted-foreground">
              Nothing that distracts.
            </span>
          </h2>

          <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground">
            From understanding your traffic to measuring meaningful
            interactions, Oryndiq keeps your analytics clear and actionable.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article
                key={feature.title}
                className={`group flex min-h-72 min-w-0 flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40 sm:p-7 ${
                  feature.wide ? "lg:col-span-2" : ""
                }`}
              >
                <div className="flex size-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </div>

                <h3 className="mt-7 text-lg leading-snug font-bold tracking-tight sm:text-xl">
                  {feature.title}
                </h3>

                <p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">
                  {feature.description}
                </p>

                <div className="mt-auto flex flex-wrap gap-2 pt-7">
                  {feature.details.map((detail) => (
                    <span
                      key={detail}
                      className="rounded-md border border-border bg-subtle px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground"
                    >
                      {detail}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const privacyDetails = [
  {
    title: "Page paths, not full URLs.",
    description:
      "The tracking SDK excludes query strings and URL fragments from recorded page paths.",
  },
  {
    title: "Session-based analytics.",
    description:
      "Session identifiers use browser session storage when available, rather than tracking cookies.",
  },
  {
    title: "Limited referral information.",
    description:
      "External referral information is reduced to the referring hostname.",
  },
  {
    title: "Separate tracking and authentication.",
    description:
      "Tracking requests omit cookies. Account authentication uses its own secure session flow.",
  },
];

export function MarketingPrivacy() {
  return (
    <section
      id="privacy"
      className="scroll-mt-6 lg:scroll-mt-28 px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <div className="flex size-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </div>

          <p className="mt-7 font-mono text-xs font-medium tracking-widest text-primary">
            02 / PRIVACY BY DESIGN
          </p>

          <h2 className="mt-5 text-3xl leading-tight font-extrabold tracking-[-0.04em] sm:text-5xl">
            Understand activity.
            <span className="block text-muted-foreground">Collect less.</span>
          </h2>

          <p className="mt-6 max-w-lg text-base leading-8 text-muted-foreground">
            Website analytics should help you make better decisions without
            collecting unnecessary information about the people using your
            website.
          </p>

          <div className="mt-8 overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border bg-subtle/50 px-5 py-3">
              <p className="font-mono text-[10px] tracking-wide text-muted-foreground">
                PAGE PATH COLLECTION EXAMPLE
              </p>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <p className="mb-2 text-xs text-muted-foreground">
                  Original URL
                </p>

                <code className="block break-all font-mono text-xs leading-6">
                  example.com/projects
                  <span className="text-muted-foreground line-through">
                    ?ref=campaign#details
                  </span>
                </code>
              </div>

              <ArrowRight
                className="size-4 rotate-90 text-primary"
                aria-hidden="true"
              />

              <div>
                <p className="mb-2 text-xs text-muted-foreground">
                  Recorded page path
                </p>

                <code className="font-mono text-sm font-medium text-primary">
                  /projects
                </code>
              </div>
            </div>
          </div>
        </div>

        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {privacyDetails.map((detail, index) => (
            <article key={detail.title} className="flex items-start gap-4 p-6">
              <span
                aria-hidden="true"
                className="mt-1 font-mono text-xs text-primary"
              >
                0{index + 1}
              </span>

              <div>
                <h3 className="text-sm font-bold">{detail.title}</h3>

                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {detail.description}
                </p>
              </div>
            </article>
          ))}

          <div className="bg-subtle/30 p-6">
            <p className="text-xs leading-6 text-muted-foreground">
              Avoid including personal information in page paths or custom event
              names when configuring your website tracking.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
