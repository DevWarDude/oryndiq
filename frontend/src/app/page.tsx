import { MarketingShell } from "@/features/marketing/components/marketing-shell";
import { MarketingHero } from "@/features/marketing/components/marketing-hero";

export default function Home() {
  return (
    <MarketingShell>
      <MarketingHero />
    </MarketingShell>
  );
}
