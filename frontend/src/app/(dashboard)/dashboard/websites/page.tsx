import type { Metadata } from "next";

import { SitesWorkspace } from "@/features/sites/components/sites-workspace";

// Protected content renders after client-side session verification.
export const instant = false;

export const metadata: Metadata = {
  title: "Websites",
};

export default function WebsitesPage() {
  return <SitesWorkspace />;
}
