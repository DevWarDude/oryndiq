# Database backup and recovery

## Backup policy

Proposed initial production targets:

- Automated daily database backups.
- An additional backup before schema migrations.
- At least 14 days of backup retention.
- Encrypted storage outside the application server.
- Recovery point objective: 24 hours or better.
- Recovery time objective: 2 hours, subject to rehearsal.

These targets must be confirmed against the hosting provider,
database size, available storage and recovery capabilities.

## Creating a logical backup

Use protected PostgreSQL service configuration and a restricted
password file or another approved secret source.

Require certificate-validated TLS for production connections.

Example:

    umask 077
    export PGSERVICE=oryndiq_backup
    pg_dump --format=custom \
      --file=oryndiq-backup.dump

Verify the command succeeded and inspect the archive:

    pg_restore --list oryndiq-backup.dump
    sha256sum oryndiq-backup.dump

An archive listing and checksum do not replace a restore rehearsal.

Encrypt and transfer the archive to approved off-server storage.

Never commit database dumps or credentials.

## Restoring a backup

Prepare a separate, empty recovery database using an authorized
migration or recovery identity.

Example:

    export PGSERVICE=oryndiq_recovery
    pg_restore --single-transaction \
      --exit-on-error \
      --no-owner \
      --no-privileges \
      --dbname=oryndiq_recovery \
      oryndiq-backup.dump

Confirm the destination before restoring.

Never overwrite the live database during a rehearsal.

The restore excludes ownership and access-control grants.
Reapply reviewed database privileges before enabling application traffic.

## Recovery verification

- Confirm applied migration history.
- Confirm account and website records.
- Confirm session and event records.
- Verify foreign keys, unique indexes and check constraints.
- Verify authentication and authorized website access.
- Verify analytics queries.
- Verify application readiness.
- Measure actual recovery time.

## Other recovery material

The database archive does not contain all deployment secrets.

Separately protect and back up:

- Authentication data-protection keys.
- Data-protection certificates and required passwords.
- Protected deployment configuration.
- Database role provisioning instructions.
- Application release artifacts.

Restrict access to these materials and keep recovery instructions
available independently of the application server.

## Automated regression

DatabaseRecoveryTests provisions a disposable PostgreSQL 17
container, applies EF Core migrations, creates synthetic records,
and verifies actual database constraints and indexes.

It produces a custom-format PostgreSQL archive and restores it
into a second, empty database in the disposable container.

The test compares account, website, session, event and migration
records and verifies constraints again after restoration.

This verifies logical recovery, not production server failover,
point-in-time recovery, off-server storage or deployed role grants.

Those capabilities require separate deployment verification.
