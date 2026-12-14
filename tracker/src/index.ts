import { resolveConfig } from "./config";
import { createSessionManager } from "./session";
import {
    createPageviewEvent,
    createCustomEvent
} from "./events";
import { sendEvent } from "./transport";
import { observeNavigation } from "./navigation";

(() => {
    const script = document.currentScript;

    if (!(script instanceof HTMLScriptElement)) {
        return;
    }

    const resolvedConfig = resolveConfig(script);

    if (!resolvedConfig) {
        return;
    }

    const config = resolvedConfig;

    if (typeof window.crypto?.randomUUID !== "function") {
        return;
    }

    const trackerWindow = window as Window & {
        __oryndiqHandlers?: Map<string, (eventName: string) => void>;
    };

    const handlers = trackerWindow.__oryndiqHandlers ??=
        new Map<string, (eventName: string) => void>();

    // Prevent duplicate initialization.
    if (handlers.has(config.trackingId)) {
        return;
    }

    const sessionManager = createSessionManager(
        config.trackingId
    );

    function trackPageview(includeReferrer = false): void {
        try {
            const event = createPageviewEvent(
                config.trackingId,
                sessionManager.getSessionId,
                includeReferrer
            );

            if (!event) {
                return;
            }

            void sendEvent(config, event).catch(() => {});
        } catch {
            // Analytics must not disrupt the website.
        }
    }

    function trackCustomEvent(eventName: string): void {
        try {
            const event = createCustomEvent(
                config.trackingId,
                eventName,
                sessionManager.getSessionId
            );

            if (!event) {
                return;
            }

            void sendEvent(config, event).catch(() => {});
        } catch {
            // Analytics must not disrupt the website.
        }
    }

    handlers.set(
        config.trackingId,
        trackCustomEvent
    );

    // Expose the public SDK interface.
    window.oryndiq ??= {
        track(eventName, trackingId) {
            if (trackingId === undefined) {
                if (handlers.size === 1) {
                    handlers.values().next().value?.(eventName);
                }

                return;
            }

            if (typeof trackingId === "string") {
                handlers
                    .get(trackingId.trim().toLowerCase())
                    ?.(eventName);
            }
        }
    };

    // Track initial pageview.
    trackPageview(true);

    // Track client-side navigation.
    observeNavigation(() => {
        trackPageview();
    });
})();
