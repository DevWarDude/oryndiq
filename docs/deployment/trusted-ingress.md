# Trusted ingress

The initial deployment assumes Nginx, Next.js and ASP.NET Core
run on the same server.

## Mandatory production requirements

- Only Nginx is publicly accessible.
- Bind Next.js and ASP.NET Core to private loopback listeners.
- Terminate HTTPS at Nginx.
- Redirect public HTTP requests to HTTPS.
- Set ReverseProxy__TrustedAddress to the actual immediate
  proxy address observed by ASP.NET Core.
- Do not enable automatic unrestricted forwarded-header
  configuration through environment variables.

For requests proxied to Next.js, Nginx must overwrite:

    proxy_set_header X-Oryndiq-Client-IP $remote_addr;

The frontend must never be publicly accessible directly,
because this header is trusted only at the ingress boundary.

For public tracker requests proxied directly to ASP.NET Core:

    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;

Do not append client-provided forwarding chains.

Only explicitly approved tracker routes should be exposed
directly through Nginx. Private authentication, website
management and analytics endpoints go through the Next.js
API proxy.

If a CDN, remote frontend host or additional proxy is introduced,
review and retest the entire trust boundary before deployment.

Production deployment must verify header spoofing protection,
network isolation, HTTPS detection and rate-limit partitioning.
