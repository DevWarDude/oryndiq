import type { Metadata } from "next";

import { WebsiteOverview } from "@/features/sites/components/website-overview";

// Protected content renders after client-side session verification.
export const instant = false;

export const metadata: Metadata = {
  title: "Overview",
};

export default function DashboardPage() {
  return <WebsiteOverview />;
}
