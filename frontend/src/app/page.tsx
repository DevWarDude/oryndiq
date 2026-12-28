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
