# Production tracker delivery

Production tracking is disabled by default.

Required activation settings:

    Tracker__EnablePublicIngestion=true
    Tracker__ScriptPath=/opt/oryndiq/tracker/tracker.js

The script path must refer to the built SDK artifact,
not an arbitrary source file.

Build and verify the SDK before publishing it.

Public reverse proxy routes:

- GET /tracker.js
- POST /api/events
- OPTIONS /api/events

The reverse proxy must enforce HTTPS, body-size limits,
trusted IP forwarding and request timeouts.

The frontend tracker origin must point to the public
HTTPS origin serving these routes.

CORS accepts syntactically valid HTTPS website origins.
The preflight request does not include a tracking ID.
Actual event ingestion checks the registered hostname,
active website and ingestion limits before persisting data.

CORS credentials are not enabled.

The SDK is served with no-store and nosniff headers.

Disable tracking by setting EnablePublicIngestion=false
and restarting the backend.

Actual browser installation and production proxy behavior
must be verified before public activation.
