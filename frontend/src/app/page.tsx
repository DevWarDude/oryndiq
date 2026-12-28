import type { Metadata } from "next";
import { MarketingShell } from "@/features/marketing/components/marketing-shell";
import { MarketingHero } from "@/features/marketing/components/marketing-hero";

import {
  MarketingFeatures,
  MarketingPrivacy,
} from "@/features/marketing/components/marketing-features";

import {
  MarketingInstallation,
  MarketingCTA,
} from "@/features/marketing/components/marketing-installation";

export const metadata: Metadata = {
  title: {
    absolute: "Oryndiq — Website analytics, simplified",
  },
  description:
    "Understand your website traffic with lightweight tracking, interactive analytics, referral reports and privacy-conscious data collection.",
  applicationName: "Oryndiq",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Oryndiq — Understand your traffic",
    description: "Meaningful website analytics in one clear workspace.",
    siteName: "Oryndiq",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Oryndiq — Understand your traffic",
    description: "Meaningful website analytics in one clear workspace.",
  },
};

export default function Home() {
  return (
    <MarketingShell>
      <MarketingHero />
      <MarketingFeatures />
      <MarketingPrivacy />
      <MarketingInstallation />
      <MarketingCTA />
    </MarketingShell>
  );
}
