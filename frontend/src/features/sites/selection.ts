import type { Site } from "./api";

type SelectionStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function selectionStorageKey(userId: string) {
  return `oryndiq:selected-website:${userId}`;
}

export function resolveSelectedSite(
  sites: readonly Site[],
  selectedId: string | null,
): Site | null {
  if (!selectedId) {
    return null;
  }

  return sites.find((site) => site.id === selectedId) ?? null;
}

export function readSelectedSiteId(
  storage: SelectionStorage | null,
  userId: string,
): string | null {
  try {
    return storage?.getItem(selectionStorageKey(userId)) ?? null;
  } catch {
    return null;
  }
}

export function persistSelectedSiteId(
  storage: SelectionStorage | null,
  userId: string,
  siteId: string | null,
): void {
  try {
    const key = selectionStorageKey(userId);

    if (siteId === null) {
      storage?.removeItem(key);
    } else {
      storage?.setItem(key, siteId);
    }
  } catch {
    // Selection remains available in memory.
  }
}
