import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

import { resolveConfig } from "../src/config.ts";
import { createSessionManager } from "../src/session.ts";
import {
    createPageviewEvent,
    createCustomEvent
} from "../src/events.ts";
import { sendEvent } from "../src/transport.ts";

const TRACKING_ID = randomUUID();
const SESSION_ID = randomUUID();
const MINUTE = 60_000;

const config = {
    trackingId: TRACKING_ID,
    endpoint: "http://localhost:5249/api/events"
};

function createStorage() {
    const data = new Map();

    return {
        getItem(key) {
            return data.get(key) ?? null;
        },

        setItem(key, value) {
            data.set(key, String(value));
        }
    };
}

function mockGlobals(t, values) {
    for (const [key, value] of Object.entries(values)) {
        const original = Object.getOwnPropertyDescriptor(
            globalThis,
            key
        );

        Object.defineProperty(globalThis, key, {
            value,
            configurable: true,
            writable: true
        });

        t.after(() => {
            if (original) {
                Object.defineProperty(
                    globalThis,
                    key,
                    original
                );
            } else {
                delete globalThis[key];
            }
        });
    }
}

function createTestEvent() {
    return {
        publicTrackingId: TRACKING_ID,
        clientEventId: randomUUID(),
        clientSessionId: SESSION_ID,
        eventType: "pageview",
        path: "/projects",
        eventName: null,
        referrer: null,
        occurredAt: new Date().toISOString()
    };
}

// 1. Configuration
test("SDK resolves its configuration correctly", () => {
    const result = resolveConfig({
        dataset: {
            site: TRACKING_ID.toUpperCase()
        },
        src: "https://analytics.example.com/tracker.js"
    });

    assert.deepEqual(result, {
        trackingId: TRACKING_ID,
        endpoint: "https://analytics.example.com/api/events"
    });
});

// 2. Session lifecycle
test("Session survives reload and expires after inactivity", t => {
    mockGlobals(t, {
        crypto: webcrypto,
        sessionStorage: createStorage()
    });

    const now = Date.now();

    const manager = createSessionManager(TRACKING_ID);
    const first = manager.getSessionId(now);

    assert.equal(
        manager.getSessionId(now + 29 * MINUTE),
        first
    );

    // Simulate a page reload.
    const reloaded = createSessionManager(TRACKING_ID);

    assert.equal(
        reloaded.getSessionId(now + 58 * MINUTE),
        first
    );

    // Exactly 30 minutes since the previous activity.
    const next = reloaded.getSessionId(
        now + 88 * MINUTE
    );

    assert.notEqual(next, first);
});

// 3. Storage fallback
test("Session manager works when storage is unavailable", t => {
    mockGlobals(t, {
        crypto: webcrypto,
        sessionStorage: {
            getItem() {
                throw new Error("Storage blocked");
            },

            setItem() {
                throw new Error("Storage blocked");
            }
        }
    });

    const manager = createSessionManager(TRACKING_ID);
    const now = Date.now();

    const first = manager.getSessionId(now);
    const second = manager.getSessionId(now + MINUTE);

    assert.equal(first, second);
});

// 4. Event generation and privacy
test("Events exclude query strings and fragments", t => {
    mockGlobals(t, {
        window: {
            location: new URL(
                "https://example.com/projects?secret=123#contact"
            ),
            crypto: webcrypto
        },
        document: {
            referrer: "https://google.com/search?q=developer"
        }
    });

    const pageview = createPageviewEvent(
        TRACKING_ID,
        () => SESSION_ID
    );

    assert.ok(pageview);
    assert.equal(pageview.path, "/projects");
    assert.equal(pageview.referrer, "google.com");
    assert.equal(pageview.eventName, null);

    const custom = createCustomEvent(
        TRACKING_ID,
        "contact_clicked",
        () => SESSION_ID
    );

    assert.ok(custom);
    assert.equal(custom.path, "/projects");
    assert.equal(custom.eventName, "contact_clicked");
    assert.equal(custom.eventType, "custom");
    assert.equal(custom.referrer, null);

    assert.notEqual(
        pageview.clientEventId,
        custom.clientEventId
    );

    assert.equal(
        pageview.clientSessionId,
        custom.clientSessionId
    );
});

// 5. Custom event validation
test("Invalid custom event names are rejected", t => {
    mockGlobals(t, {
        window: {
            location: new URL("https://example.com/"),
            crypto: webcrypto
        }
    });

    for (const name of [
        "",
        "contact clicked",
        "user@example.com",
        "a".repeat(101),
        "contact_clicked\n"
    ]) {
        assert.equal(
            createCustomEvent(
                TRACKING_ID,
                name,
                () => SESSION_ID
            ),
            null
        );
    }
});

// 6. Retry and idempotency
test("Transport retries without changing event identity", async t => {
    const bodies = [];

    mockGlobals(t, {
        fetch: async (url, options) => {
            bodies.push(options.body);

            assert.equal(options.credentials, "omit");
            assert.equal(options.referrerPolicy, "no-referrer");

            if (bodies.length === 1) {
                return new Response(null, {
                    status: 503,
                    headers: {
                        "Retry-After": "0"
                    }
                });
            }

            return new Response(null, {
                status: 204
            });
        }
    });

    assert.equal(
        await sendEvent(config, createTestEvent()),
        true
    );

    assert.equal(bodies.length, 2);
    assert.equal(bodies[0], bodies[1]);
});

// 7. Non-retryable responses
test("Transport does not retry invalid requests or excessive delays", async t => {
    let attempts = 0;
    let status = 400;

    mockGlobals(t, {
        fetch: async () => {
            attempts++;

            return new Response(null, {
                status,
                headers: {
                    "Retry-After": "120"
                }
            });
        }
    });

    assert.equal(
        await sendEvent(config, createTestEvent()),
        false
    );

    assert.equal(attempts, 1);

    attempts = 0;
    status = 429;

    assert.equal(
        await sendEvent(config, createTestEvent()),
        false
    );

    assert.equal(attempts, 1);
});

// 8. Bounded retries
test("Transport stops after three failed attempts", async t => {
    let attempts = 0;

    mockGlobals(t, {
        fetch: async () => {
            attempts++;

            return new Response(null, {
                status: 503,
                headers: {
                    "Retry-After": "0"
                }
            });
        }
    });

    assert.equal(
        await sendEvent(config, createTestEvent()),
        false
    );

    assert.equal(attempts, 3);
});

// 9. Complete SDK integration
test("SDK tracks navigation and custom events without duplicate initialization", () => {
    const events = [];
    const browser = new EventTarget();

    browser.location = new URL(
        "https://example.com/projects"
    );

    browser.crypto = webcrypto;

    browser.history = {
        pushState(state, title, url) {
            browser.location = new URL(
                url,
                browser.location
            );
        },

        replaceState(state, title, url) {
            browser.location = new URL(
                url,
                browser.location
            );
        }
    };

    class MockScript {
        dataset = { site: TRACKING_ID };
        src = "https://analytics.example.com/tracker.js";
    }

    const context = createContext({
        window: browser,

        document: {
            currentScript: new MockScript(),
            referrer: "https://google.com/"
        },

        HTMLScriptElement: MockScript,
        crypto: webcrypto,
        sessionStorage: createStorage(),

        URL,
        AbortController,
        setTimeout,
        clearTimeout,
        console,

        fetch: async (url, options) => {
            events.push(JSON.parse(options.body));

            return new Response(null, {
                status: 204
            });
        }
    });

    const bundle = readFileSync(
        new URL("./tracker.js", import.meta.url),
        "utf8"
    );

    // Load the complete SDK twice.
    runInContext(bundle, context);
    runInContext(bundle, context);

    assert.equal(events.length, 1);

    browser.history.pushState({}, "", "/about");
    browser.history.pushState({}, "", "/about?page=2");
    browser.history.pushState({}, "", "/about#contact");

    browser.history.replaceState({}, "", "/contact");

    browser.location = new URL(
        "https://example.com/projects"
    );

    browser.dispatchEvent(new Event("popstate"));

    browser.oryndiq.track("contact_clicked");

    assert.equal(events.length, 5);

    assert.deepEqual(
        events.map(event => event.path),
        [
            "/projects",
            "/about",
            "/contact",
            "/projects",
            "/projects"
        ]
    );

    assert.equal(events[0].referrer, "google.com");
    assert.equal(events[1].referrer, null);

    assert.equal(events[4].eventType, "custom");
    assert.equal(events[4].eventName, "contact_clicked");

    assert.equal(
        new Set(events.map(event => event.clientSessionId)).size,
        1
    );

    assert.equal(
        new Set(events.map(event => event.clientEventId)).size,
        5
    );
});
