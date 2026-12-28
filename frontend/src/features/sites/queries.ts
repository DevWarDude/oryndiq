import { queryOptions } from "@tanstack/react-query";

import { privateQueryKey } from "../auth/session";
import { getSites } from "./api";

export function sitesQueryOptions(userId: string) {
  return queryOptions({
    queryKey: privateQueryKey(userId, "websites"),
    queryFn: ({ signal }) => getSites(signal),
  });
}
