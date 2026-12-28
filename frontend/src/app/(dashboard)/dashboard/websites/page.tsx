import type { Metadata } from "next";

import { SitesWorkspace } from "@/features/sites/components/sites-workspace";

export const metadata: Metadata = {
  title: "Websites",
};

export default function WebsitesPage() {
  return <SitesWorkspace />;
}
