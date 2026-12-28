const CHANNEL_NAME = "oryndiq-session";

export function notifySessionChange(): void {
  if (typeof BroadcastChannel === "undefined") {
    return;
  }

  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);

    try {
      channel.postMessage("session-changed");
    } finally {
      channel.close();
    }
  } catch {
    // Session verification on focus remains available.
  }
}

export function subscribeToSessionChanges(onChange: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => {};
  }

  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);

    channel.onmessage = (event) => {
      if (event.data === "session-changed") {
        onChange();
      }
    };

    return () => channel.close();
  } catch {
    return () => {};
  }
}
