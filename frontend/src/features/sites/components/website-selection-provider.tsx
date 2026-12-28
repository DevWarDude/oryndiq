"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { useQuery } from "@tanstack/react-query";

import { useCurrentUser } from "@/features/auth/components/session-gate";

import type { Site } from "../api";
import { sitesQueryOptions } from "../queries";

import {
  readSelectedSiteId,
  persistSelectedSiteId,
  resolveSelectedSite,
} from "../selection";

type WebsiteSelection = {
  sites: Site[];
  selectedSite: Site | null;
  status: "pending" | "success" | "error";
  error: unknown;
  selectSite: (siteId: string | null) => boolean;
  retry: () => void;
};

const WebsiteSelectionContext = createContext<WebsiteSelection | null>(null);

function getStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function WebsiteSelectionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const user = useCurrentUser();

  const query = useQuery(sitesQueryOptions(user.id));

  const [selectedId, setSelectedId] = useState<string | null>(() =>
    readSelectedSiteId(getStorage(), user.id),
  );

  const sites = query.isSuccess ? query.data : [];

  const selectedSite = resolveSelectedSite(sites, selectedId);

  function selectSite(siteId: string | null): boolean {
    if (siteId !== null && !resolveSelectedSite(sites, siteId)) {
      return false;
    }

    setSelectedId(siteId);

    persistSelectedSiteId(getStorage(), user.id, siteId);

    return true;
  }

  return (
    <WebsiteSelectionContext.Provider
      value={{
        sites,
        selectedSite,
        status: query.status,
        error: query.error,
        selectSite,
        retry: () => {
          void query.refetch();
        },
      }}
    >
      {children}
    </WebsiteSelectionContext.Provider>
  );
}

export function useWebsiteSelection() {
  const context = useContext(WebsiteSelectionContext);

  if (!context) {
    throw new Error("Website selection requires WebsiteSelectionProvider.");
  }

  return context;
}
