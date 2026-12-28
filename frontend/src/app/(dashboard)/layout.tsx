import type { Metadata } from "next";
import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/layout/workspace-shell";

import { SessionGate } from "@/features/auth/components/session-gate";

import { WebsiteSelectionProvider } from "@/features/sites/components/website-selection-provider";

import { AnalyticsPeriodProvider } from "@/features/analytics/components/analytics-period-provider";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SessionGate>
      <WebsiteSelectionProvider>
        <AnalyticsPeriodProvider>
          <WorkspaceShell>{children}</WorkspaceShell>
        </AnalyticsPeriodProvider>
      </WebsiteSelectionProvider>
    </SessionGate>
  );
}
