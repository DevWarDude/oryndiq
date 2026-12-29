export type EmailLinkCredentials = {
  userId: string;
  token: string;
};

export type EmailLinkResult =
  | { kind: "missing" }
  | { kind: "invalid" }
  | {
      kind: "ready";
      credentials: EmailLinkCredentials;
    };

const GUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

export function parseEmailLinkFragment(fragment: string): EmailLinkResult {
  if (!fragment) {
    return { kind: "missing" };
  }

  if (!fragment.startsWith("#") || fragment.length > 8192) {
    return { kind: "invalid" };
  }

  const parameters = new URLSearchParams(fragment.slice(1));

  if (
    Array.from(parameters.keys()).length !== 2 ||
    parameters.getAll("userId").length !== 1 ||
    parameters.getAll("token").length !== 1
  ) {
    return { kind: "invalid" };
  }

  const userId = parameters.get("userId") ?? "";
  const token = parameters.get("token") ?? "";

  if (
    userId.length !== 36 ||
    !GUID_PATTERN.test(userId) ||
    userId === EMPTY_GUID ||
    token.length === 0 ||
    token.length > 4096 ||
    /[^A-Za-z0-9_-]/.test(token)
  ) {
    return { kind: "invalid" };
  }

  return {
    kind: "ready",
    credentials: { userId, token },
  };
}
