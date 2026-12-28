import type { Metadata } from "next";

import { WebsiteOverview } from "@/features/sites/components/website-overview";

export const metadata: Metadata = {
  title: "Overview",
};

export default function DashboardPage() {
  return <WebsiteOverview />;
}
