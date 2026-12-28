import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

const navigationLink =
  "rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary";

const primaryLink =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export function MarketingHeader() {
  return (
    <header className="relative z-40 border-b border-border bg-background/95 backdrop-blur-xl lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-3 px-4 py-3 sm:px-8 lg:flex-nowrap lg:gap-x-5 lg:py-4">
        <Link
          href="/"
          aria-label="Oryndiq homepage"
          className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-primary"
        >
          <BrandLogo />
        </Link>

        <nav
          aria-label="Main navigation"
          className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-3 border-t border-border pt-3 lg:order-2 lg:w-auto lg:border-0 lg:pt-0"
        >
          <a href="#overview" className={navigationLink}>
            Overview
          </a>

          <a href="#features" className={navigationLink}>
            Features
          </a>

          <a href="#privacy" className={navigationLink}>
            Privacy
          </a>

          <a href="#installation" className={navigationLink}>
            Installation
          </a>

          <Link href="/dashboard" className={navigationLink}>
            Dashboard
          </Link>

          <Link
            href="/register"
            className="rounded-sm text-sm font-bold text-primary focus-visible:outline-2 focus-visible:outline-primary sm:hidden"
          >
            Get started
          </Link>
        </nav>

        <div className="order-2 flex shrink-0 items-center gap-3 lg:order-3">
          <ThemeSwitcher />

          <Link
            href="/login"
            className="rounded-sm text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            Log in
          </Link>

          <Link
            href="/register"
            className={`${primaryLink} hidden sm:inline-flex`}
          >
            Get started
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Link
              href="/"
              className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Oryndiq homepage"
            >
              <BrandLogo />
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-muted-foreground">
              Clear, meaningful website analytics. Understand your traffic
              without unnecessary complexity.
            </p>
          </div>

          <nav aria-label="Product links">
            <h2 className="text-sm font-bold">Product</h2>

            <div className="mt-5 flex flex-col items-start gap-4">
              <Link href="#overview" className={navigationLink}>
                Overview
              </Link>

              <Link href="#features" className={navigationLink}>
                Features
              </Link>

              <Link href="#privacy" className={navigationLink}>
                Privacy
              </Link>

              <Link href="#installation" className={navigationLink}>
                Installation
              </Link>

              <Link href="/dashboard" className={navigationLink}>
                Dashboard
              </Link>
            </div>
          </nav>

          <nav aria-label="Account links">
            <h2 className="text-sm font-bold">Account</h2>

            <div className="mt-5 flex flex-col items-start gap-4">
              <Link href="/login" className={navigationLink}>
                Log in
              </Link>

              <Link href="/register" className={navigationLink}>
                Create an account
              </Link>

              <Link href="/forgot-password" className={navigationLink}>
                Reset password
              </Link>
            </div>
          </nav>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <p className="font-mono text-xs text-muted-foreground">© Oryndiq</p>

          <p className="text-xs text-muted-foreground">Built for clarity.</p>
        </div>
      </div>
    </footer>
  );
}

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <MarketingHeader />

      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
        {children}
      </main>

      <MarketingFooter />
    </div>
  );
}
