import type { Metadata } from "next";

import { DashboardConcept } from "@/components/design/dashboard-concept";

export const metadata: Metadata = {
  title: "Dashboard Design Preview",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardPreviewPage() {
  return <DashboardConcept />;
}
