# Production authentication activation

Public authentication flows are disabled by default outside
the Development environment.

Configuration:

    Authentication__EnablePublicFlows=false

Enable public authentication only after verifying:

- HTTPS termination and trusted ingress.
- Private frontend and backend listeners.
- Secure authentication and CSRF cookies.
- Persistent encrypted Data Protection keys.
- Secure backups of the key ring and encryption certificate.
- Production SMTP delivery.
- Correct public verification and recovery link origins.
- Database connectivity and applied migrations.
- Authentication rate limiting and spoofing protection.

After completing these checks, explicitly configure:

    Authentication__EnablePublicFlows=true

Restart the backend and verify registration, email verification,
login, password recovery and logout.

To disable new public authentication flows, set the value
back to false and restart the backend.

Disabling public flows does not revoke existing sessions.
Authenticated users can still log out.

Development authentication remains enabled and uses Mailpit.

Production authentication requests require HTTPS after
trusted forwarded-header processing.
