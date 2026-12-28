import type { QueryClient } from "@tanstack/react-query";

import { getCurrentUser } from "./api";

export const SESSION_QUERY_KEY = ["auth", "session"] as const;

export function privateQueryKey(userId: string, ...segments: unknown[]) {
  return ["private", userId, ...segments] as const;
}

export function discardPrivateQueries(
  client: QueryClient,
  currentUserId: string | null,
): void {
  client.removeQueries({
    predicate: ({ queryKey }) =>
      queryKey[0] === "private" &&
      (currentUserId === null || queryKey[1] !== currentUserId),
  });
}

export async function verifySession(client: QueryClient, signal?: AbortSignal) {
  try {
    const user = await getCurrentUser(signal);

    signal?.throwIfAborted();

    discardPrivateQueries(client, user?.id ?? null);

    return user;
  } catch (error) {
    if (!signal?.aborted) {
      discardPrivateQueries(client, null);
    }

    throw error;
  }
}
