"use client";

import type { ReactNode } from "react";

import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Globe,
  ChartLine,
  FileText,
  ArrowUpRight,
  MousePointerClick,
  Code,
  Settings,
} from "lucide-react";

import {
  DashboardShell,
  type DashboardNavigationGroup,
} from "./dashboard-shell";

import { useWebsiteSelection } from "@/features/sites/components/website-selection-provider";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const { selectedSite } = useWebsiteSelection();

  const navigation: DashboardNavigationGroup[] = [
    {
      label: "Workspace",
      items: [
        {
          label: "Overview",
          icon: LayoutDashboard,
          href: "/dashboard",
          active: pathname === "/dashboard",
        },
        {
          label: "Websites",
          icon: Globe,
          href: "/dashboard/websites",
          active:
            pathname === "/dashboard/websites" ||
            pathname.startsWith("/dashboard/websites/"),
        },
      ],
    },
    {
      label: "Analytics",
      items: [
        {
          label: "Traffic",
          icon: ChartLine,
          href: "/dashboard/traffic",
          active: pathname === "/dashboard/traffic",
        },
        {
          label: "Pages",
          icon: FileText,
          href: "/dashboard/pages",
          active: pathname === "/dashboard/pages",
        },
        {
          label: "Sources",
          icon: ArrowUpRight,
          href: "/dashboard/sources",
          active: pathname === "/dashboard/sources",
        },
        {
          label: "Events",
          icon: MousePointerClick,
          href: "/dashboard/events",
          active: pathname === "/dashboard/events",
        },
      ],
    },
    {
      label: "Settings",
      items: [
        {
          label: "Installation",
          icon: Code,
          href: "/dashboard/installation",
          active: pathname === "/dashboard/installation",
        },
        {
          label: "Settings",
          icon: Settings,
          href: "/dashboard/settings",
          active: pathname === "/dashboard/settings",
        },
      ],
    },
  ];

  return (
    <DashboardShell
      navigation={navigation}
      websiteName={selectedSite?.name ?? "No website selected"}
      footerLabel="Signed in"
    >
      {children}
    </DashboardShell>
  );
}
