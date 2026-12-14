export type TrackerConfig = Readonly<{
    trackingId: string;
    endpoint: string;
}>;

type BaseEvent = {
    publicTrackingId: string;
    clientEventId: string;
    clientSessionId: string;
    path: string;
    referrer: string | null;
    occurredAt: string;
};

export type PageviewEvent = BaseEvent & {
    eventType: "pageview";
    eventName: null;
};

export type CustomEvent = BaseEvent & {
    eventType: "custom";
    eventName: string;
};

export type AnalyticsEvent = PageviewEvent | CustomEvent;


export type OryndiqApi = {
    track: (eventName: string, trackingId?: string) => void;
};

declare global {
    interface Window {
        oryndiq?: OryndiqApi;
    }
}
