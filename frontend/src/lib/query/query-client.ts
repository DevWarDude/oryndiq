import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/errors";

export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 1) {
    return false;
  }

  if (!(error instanceof ApiError)) {
    return false;
  }

  if (error.kind === "network") {
    return true;
  }

  return (
    error.kind === "http" &&
    error.status !== null &&
    [502, 503, 504].includes(error.status)
  );
}

export function createQueryClient(): QueryClient {
  const isServer = typeof window === "undefined";

  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: isServer ? Infinity : 5 * 60_000,

        retry: isServer ? false : shouldRetryQuery,
        retryDelay: 1_000,

        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },

      mutations: {
        retry: false,
        networkMode: "always",
      },
    },
  });
}
