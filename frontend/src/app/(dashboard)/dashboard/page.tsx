import Link from "next/link";
import type { Metadata } from "next";

import { Globe, ShieldCheck } from "lucide-react";

import { LogoutButton } from "@/features/auth/components/logout-button";

export const metadata: Metadata = {
  title: "Overview",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 xl:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold text-success">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Authenticated session
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.045em]">
            Overview
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Welcome to your Oryndiq workspace.
          </p>
        </div>

        <LogoutButton />
      </header>

      <section className="flex min-h-80 flex-col items-center justify-center rounded-panel border border-border bg-card px-6 py-12 text-center">
        <div className="flex size-14 items-center justify-center rounded-xl bg-accent text-primary">
          <Globe className="size-6" aria-hidden="true" />
        </div>

        <h2 className="mt-5 text-xl font-bold tracking-tight">
          No website selected
        </h2>

        <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          Your website analytics will appear here once a website is selected.
        </p>

        <Link
          href="/dashboard/websites"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
        >
          Manage websites
        </Link>
      </section>
    </main>
  );
}
