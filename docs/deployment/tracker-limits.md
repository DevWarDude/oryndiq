# Tracker ingestion limits

Initial single-instance limits:

- 120 requests per minute per IPv4 address or IPv6 /64.
- 600 admitted requests per minute per registered website.
- 16 concurrent event ingestion requests.
- No waiting queue.
- Existing 16 KiB request body limit.

Website permits are charged only after resolving an active
website and matching its registered origin.

Repeated client requests consume permits, including duplicate
events. Internal transaction retries do not consume extra
website permits.

Exceeding the website or concurrency budget returns HTTP 429
with Retry-After.

These limits are process-local and reset on restart. They
are not distributed quotas or a guarantee against all abuse.
Tune them using measured production workload.

The reverse proxy must also enforce request size limits,
timeouts and trusted client IP forwarding.

Origin matching does not authenticate non-browser clients
or prove domain ownership.
