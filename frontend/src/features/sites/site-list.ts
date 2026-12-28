import type { Site } from "./api";

export type SiteStatusFilter = "all" | "active" | "inactive";

export function getSiteCounts(sites: Site[]) {
  const active = sites.filter((site) => site.isActive).length;

  return {
    total: sites.length,
    active,
    inactive: sites.length - active,
  };
}

export function filterSites(
  sites: Site[],
  search: string,
  status: SiteStatusFilter,
): Site[] {
  const term = search.trim().toLowerCase();

  return sites.filter((site) => {
    const matchesStatus =
      status === "all" ||
      (status === "active" && site.isActive) ||
      (status === "inactive" && !site.isActive);

    const matchesSearch =
      !term ||
      site.name.toLowerCase().includes(term) ||
      site.domain.toLowerCase().includes(term);

    return matchesStatus && matchesSearch;
  });
}
