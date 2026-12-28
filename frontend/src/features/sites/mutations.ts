import type { QueryClient } from "@tanstack/react-query";

import { createSite, updateSite, deactivateSite } from "./api";

import type { CreateSiteInput } from "./validation";
import { sitesQueryOptions } from "./queries";

export type SiteChange =
  | {
      kind: "create";
      input: CreateSiteInput;
    }
  | {
      kind: "rename";
      siteId: string;
      name: string;
    }
  | {
      kind: "pause";
      siteId: string;
    }
  | {
      kind: "resume";
      siteId: string;
    };

export async function saveSiteChange(
  client: QueryClient,
  userId: string,
  change: SiteChange,
): Promise<void> {
  switch (change.kind) {
    case "create":
      await createSite(change.input);
      break;

    case "rename":
      await updateSite(change.siteId, {
        name: change.name,
      });
      break;

    case "pause":
      await deactivateSite(change.siteId);
      break;

    case "resume":
      await updateSite(change.siteId, {
        isActive: true,
      });
      break;
  }

  void client.invalidateQueries({
    queryKey: sitesQueryOptions(userId).queryKey,
    exact: true,
  });
}
