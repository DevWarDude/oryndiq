import type { AnalyticsEvent, TrackerConfig } from "./types";

const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT = 8_000;
const MAX_RETRY_DELAY = 60_000;

const RETRYABLE_STATUSES = new Set([
    408,
    429,
    500,
    502,
    503,
    504
]);

export async function sendEvent(
    config: TrackerConfig,
    event: AnalyticsEvent
): Promise<boolean> {
    const body = JSON.stringify(event);

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        const response = await sendRequest(
            config.endpoint,
            body
        );

        if (response?.status === 204) {
            return true;
        }

        if (
            response &&
            !RETRYABLE_STATUSES.has(response.status)
        ) {
            return false;
        }

        if (attempt === MAX_ATTEMPTS) {
            return false;
        }

        const delay = getRetryDelay(response, attempt);

        if (delay > MAX_RETRY_DELAY) {
            return false;
        }

        await sleep(delay);
    }

    return false;
}

async function sendRequest(
    endpoint: string,
    body: string
): Promise<Response | null> {
    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        REQUEST_TIMEOUT
    );

    try {
        return await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body,
            credentials: "omit",
            referrerPolicy: "no-referrer",
            redirect: "error",
            keepalive: true,
            signal: controller.signal
        });
    } catch {
        return null;
    } finally {
        clearTimeout(timeout);
    }
}

function getRetryDelay(
    response: Response | null,
    attempt: number
): number {
    const retryAfter = response?.headers.get("Retry-After");

    if (retryAfter) {
        if (/^\d+$/.test(retryAfter)) {
            return Number(retryAfter) * 1000;
        }

        const retryDate = Date.parse(retryAfter);

        if (!Number.isNaN(retryDate)) {
            return Math.max(0, retryDate - Date.now());
        }
    }

    if (response?.status === 429) {
        return MAX_RETRY_DELAY;
    }

    const backoff = 500 * Math.pow(2, attempt - 1);
    const jitter = Math.random() * 250;

    return backoff + jitter;
}

function sleep(milliseconds: number): Promise<void> {
    return new Promise(resolve =>
        setTimeout(resolve, milliseconds)
    );
}
