import Link from "next/link";
import type { ReactNode } from "react";

import { ChevronRight, Globe, type LucideIcon } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { DialogClose } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type DashboardNavigationItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  active?: boolean;
};

export type DashboardNavigationGroup = {
  label: string;
  items: DashboardNavigationItem[];
};

type DashboardShellProps = {
  children: ReactNode;
  navigation: DashboardNavigationGroup[];
  websiteName: string;
  footerLabel: string;
};

type SidebarProps = Omit<DashboardShellProps, "children"> & {
  mobile?: boolean;
};

function SidebarItem({
  item,
  mobile,
}: {
  item: DashboardNavigationItem;
  mobile: boolean;
}) {
  const className = cn(
    "flex min-h-10 items-center gap-3 rounded-md px-3 text-[13px] font-semibold",
    "transition-colors",
    item.active ? "bg-accent text-primary" : "text-muted-foreground",
    item.href
      ? "hover:bg-accent hover:text-foreground"
      : "cursor-default opacity-60",
  );

  const content = (
    <>
      <item.icon className="size-4 shrink-0" aria-hidden="true" />

      <span className="truncate">{item.label}</span>
    </>
  );

  if (!item.href) {
    return (
      <span
        role="link"
        aria-disabled="true"
        title="Not available in this preview"
        className={className}
      >
        {content}
      </span>
    );
  }

  const link = (
    <Link
      href={item.href}
      aria-current={item.active ? "page" : undefined}
      className={className}
    >
      {content}
    </Link>
  );

  return mobile ? <DialogClose asChild>{link}</DialogClose> : link;
}

function DashboardSidebar({
  navigation,
  websiteName,
  footerLabel,
  mobile = false,
}: SidebarProps) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="px-6 py-6 pr-14">
        <BrandLogo />
      </div>

      <div className="mx-4 mb-7 rounded-panel border border-border bg-background p-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
            <Globe className="size-4" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold">Personal workspace</p>

            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {websiteName}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-7 px-3">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
              {group.label}
            </p>

            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.label}>
                  <SidebarItem item={item} mobile={mobile} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-10 border-t border-border p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary">
            O
          </div>

          <div className="min-w-0">
            <p className="text-sm font-bold">Workspace</p>

            <p className="truncate text-xs text-muted-foreground">
              {footerLabel}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({
  children,
  navigation,
  websiteName,
  footerLabel,
}: DashboardShellProps) {
  const sidebarProps = {
    navigation,
    websiteName,
    footerLabel,
  };

  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[224px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh self-start overflow-y-auto border-r border-border bg-card lg:block">
        <DashboardSidebar {...sidebarProps} />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <MobileNavigation>
              <DashboardSidebar {...sidebarProps} mobile />
            </MobileNavigation>

            <span className="sm:hidden">
              <BrandLogo compact />
            </span>

            <span className="hidden sm:block">
              <BrandLogo />
            </span>
          </div>

          <div className="hidden min-w-0 items-center gap-2 text-xs lg:flex">
            <span className="text-muted-foreground">Workspace</span>

            <ChevronRight
              className="size-3 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />

            <span className="truncate font-semibold">{websiteName}</span>
          </div>

          <ThemeSwitcher />
        </header>

        {children}
      </div>
    </div>
  );
}
