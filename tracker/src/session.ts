type SessionState = {
    id: string;
    lastActivityAt: number;
};

const SESSION_TIMEOUT = 30 * 60 * 1000;

const GUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createSessionManager(trackingId: string) {
    const storageKey = `oryndiq:session:${trackingId}`;

    let session = readSession(storageKey);

    function getSessionId(now = Date.now()): string {
        const expired =
            !session ||
            now < session.lastActivityAt ||
            now - session.lastActivityAt >= SESSION_TIMEOUT;

        const id = expired
            ? crypto.randomUUID()
            : session!.id;

        session = {
            id,
            lastActivityAt: now
        };

        try {
            sessionStorage.setItem(
                storageKey,
                JSON.stringify(session)
            );
        } catch {
            // Continue using the in-memory session
            // when browser storage is unavailable.
        }

        return id;
    }

    return {
        getSessionId
    };
}

function readSession(key: string): SessionState | null {
    try {
        const raw = sessionStorage.getItem(key);

        if (!raw) {
            return null;
        }

        const value: unknown = JSON.parse(raw);

        if (
            typeof value !== "object" ||
            value === null ||
            !("id" in value) ||
            !("lastActivityAt" in value)
        ) {
            return null;
        }

        if (
            typeof value.id !== "string" ||
            !GUID_PATTERN.test(value.id) ||
            value.id === "00000000-0000-0000-0000-000000000000" ||
            typeof value.lastActivityAt !== "number" ||
            !Number.isSafeInteger(value.lastActivityAt) ||
            value.lastActivityAt < 0
        ) {
            return null;
        }

        return {
            id: value.id,
            lastActivityAt: value.lastActivityAt
        };
    } catch {
        return null;
    }
}
