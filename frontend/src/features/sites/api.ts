import { apiGet, apiMutate } from "../../lib/api/client";

import { normalizeDomain, type CreateSiteInput } from "./validation";

export type Site = {
  id: string;
  name: string;
  domain: string;
  publicTrackingId: string;
  isActive: boolean;
  createdAt: string;
};

export type UpdateSiteInput = {
  name?: string;
  isActive?: boolean;
};

const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

export function isGuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    GUID_PATTERN.test(value) &&
    value !== EMPTY_GUID
  );
}

export function sitePath(id: string): `/api/sites/${string}` {
  if (!isGuid(id)) {
    throw new TypeError("Invalid website identifier.");
  }

  return `/api/sites/${id}`;
}

function decodeSite(data: unknown): Site {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("Invalid website response.");
  }

  const value = data as Record<string, unknown>;

  if (
    !isGuid(value.id) ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    typeof value.domain !== "string" ||
    value.domain.trim().length === 0 ||
    !isGuid(value.publicTrackingId) ||
    typeof value.isActive !== "boolean" ||
    typeof value.createdAt !== "string" ||
    !Number.isFinite(Date.parse(value.createdAt))
  ) {
    throw new Error("Invalid website response.");
  }

  return {
    id: value.id,
    name: value.name,
    domain: value.domain,
    publicTrackingId: value.publicTrackingId,
    isActive: value.isActive,
    createdAt: value.createdAt,
  };
}

function decodeSites(data: unknown): Site[] {
  if (!Array.isArray(data)) {
    throw new Error("Invalid website list response.");
  }

  return data.map(decodeSite);
}

export function getSites(signal?: AbortSignal): Promise<Site[]> {
  return apiGet("/api/sites", {
    signal,
    decode: decodeSites,
  });
}

export async function getSite(id: string, signal?: AbortSignal): Promise<Site> {
  return apiGet(sitePath(id), {
    signal,
    decode: decodeSite,
  });
}

export function createSite(input: CreateSiteInput): Promise<Site> {
  return apiMutate("/api/sites", {
    method: "POST",
    body: {
      name: input.name.trim(),
      domain: normalizeDomain(input.domain),
    },
    decode: decodeSite,
  });
}

export async function updateSite(
  id: string,
  input: UpdateSiteInput,
): Promise<Site> {
  return apiMutate(sitePath(id), {
    method: "PATCH",
    body: {
      name: input.name?.trim(),
      isActive: input.isActive,
    },
    decode: decodeSite,
  });
}

export async function deactivateSite(id: string): Promise<void> {
  return apiMutate(sitePath(id), {
    method: "DELETE",
    response: "empty",
  });
}
