import type { TrackerConfig } from "./types";

const GUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMPTY_GUID =
    "00000000-0000-0000-0000-000000000000";

export function resolveConfig(
    script: HTMLScriptElement
): TrackerConfig | null {
    const trackingId = script.dataset.site
        ?.trim()
        .toLowerCase();

    if (
        !trackingId ||
        !GUID_PATTERN.test(trackingId) ||
        trackingId === EMPTY_GUID
    ) {
        console.warn(
            "[Oryndiq] Missing or invalid public tracking ID."
        );

        return null;
    }

    const endpoint = new URL(
        "/api/events",
        script.src
    );

    if (
        endpoint.protocol !== "https:" &&
        endpoint.protocol !== "http:"
    ) {
        return null;
    }

    return {
        trackingId,
        endpoint: endpoint.toString()
    };
}
