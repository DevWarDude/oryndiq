import type { PageviewEvent, CustomEvent } from "./types";

export function createPageviewEvent(
    trackingId: string,
    getSessionId: (now: number) => string,
    includeReferrer = true
): PageviewEvent | null {
    const path = getPagePath();

    if (path === null) {
        return null;
    }

    const now = Date.now();

    return {
        publicTrackingId: trackingId,
        clientEventId: window.crypto.randomUUID(),
        clientSessionId: getSessionId(now),
        eventType: "pageview",
        path,
        eventName: null,
        referrer: includeReferrer
            ? getReferrerHostname()
            : null,
        occurredAt: new Date(now).toISOString()
    };
}

export function createCustomEvent(
    trackingId: string,
    eventName: string,
    getSessionId: (now: number) => string
): CustomEvent | null {
    if (
        typeof eventName !== "string" ||
        eventName.length === 0 ||
        eventName.length > 100 ||
        /[^a-zA-Z0-9_.-]/.test(eventName)
    ) {
        return null;
    }

    const path = getPagePath();

    if (path === null) {
        return null;
    }

    const now = Date.now();

    return {
        publicTrackingId: trackingId,
        clientEventId: window.crypto.randomUUID(),
        clientSessionId: getSessionId(now),
        eventType: "custom",
        path,
        eventName,
        referrer: null,
        occurredAt: new Date(now).toISOString()
    };
}

function getPagePath(): string | null {
    const path = window.location.pathname;

    if (
        path.length === 0 ||
        path.length > 2048 ||
        !path.startsWith("/") ||
        path.startsWith("//") ||
        /[\s\x00-\x1f\x7f-\x9f?#\\]/u.test(path)
    ) {
        return null;
    }

    return path;
}

function getReferrerHostname(): string | null {
    if (!document.referrer) {
        return null;
    }

    try {
        const referrer = new URL(document.referrer);

        if (
            referrer.protocol !== "https:" &&
            referrer.protocol !== "http:"
        ) {
            return null;
        }

        const hostname = referrer.hostname.toLowerCase();

        if (
            hostname === window.location.hostname.toLowerCase() ||
            hostname.length > 253
        ) {
            return null;
        }

        const labels = hostname.split(".");

        const valid =
            labels.length >= 2 &&
            labels.every(label =>
                /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)
            ) &&
            /[a-z]/i.test(labels.at(-1) ?? "");

        return valid ? hostname : null;
    } catch {
        return null;
    }
}
