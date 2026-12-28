import type { Metadata } from "next";
import type { ReactNode } from "react";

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
} from "@/components/layout/dashboard-shell";

import { SessionGate } from "@/features/auth/components/session-gate";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

const navigation: DashboardNavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        icon: LayoutDashboard,
        href: "/dashboard",
        active: true,
      },
      {
        label: "Websites",
        icon: Globe,
      },
    ],
  },
  {
    label: "Analytics",
    items: [
      {
        label: "Traffic",
        icon: ChartLine,
      },
      {
        label: "Pages",
        icon: FileText,
      },
      {
        label: "Sources",
        icon: ArrowUpRight,
      },
      {
        label: "Events",
        icon: MousePointerClick,
      },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        label: "Installation",
        icon: Code,
      },
      {
        label: "Settings",
        icon: Settings,
      },
    ],
  },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SessionGate>
      <DashboardShell
        navigation={navigation}
        websiteName="No website selected"
        footerLabel="Signed in"
      >
        {children}
      </DashboardShell>
    </SessionGate>
  );
}
