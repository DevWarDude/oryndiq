import type { Metadata } from "next";

import { WebsiteInstallation } from "@/features/sites/components/website-installation";

// Protected content renders after client-side session verification.
export const instant = false;

export const metadata: Metadata = {
  title: "Installation",
};

export default function InstallationPage() {
  return <WebsiteInstallation />;
}
