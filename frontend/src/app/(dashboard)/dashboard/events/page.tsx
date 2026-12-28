import type { Metadata } from "next";

import { ReportWorkspace } from "@/features/analytics/components/report-workspace";

export const instant = false;

export const metadata: Metadata = {
  title: "Events",
  robots: {
    index: false,
    follow: false,
  },
};

export default function Page() {
  return <ReportWorkspace view="events" />;
}
