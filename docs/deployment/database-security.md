# Production database security

## Connection security

Inject ConnectionStrings__OryndiqDatabase through protected
deployment configuration.

Use SSL Mode=VerifyFull and the database provider's verified
hostname. Install the provider CA or configure Root Certificate
when necessary.

The API limits each production connection pool to 24 connections.
The provider may require a smaller limit.

Sensitive parameter logging and PostgreSQL error details are disabled.

Do not log connection strings or commit credentials.

## Database roles

Use separate database identities:

- Provisioning administrator: creates database roles and privileges.
- Migration owner: owns the application schema objects and applies
  reviewed migrations.
- Runtime application role: receives only the privileges required
  by Oryndiq at runtime.

The runtime role must not:

- Be a superuser.
- Own the database or application tables.
- Create databases or roles.
- Have replication or bypass-RLS privileges.
- Inherit the migration owner's privileges.
- Create objects in the application schema.
- Alter or drop application tables.

Grant schema USAGE and the necessary SELECT, INSERT, UPDATE and
DELETE permissions on reviewed application tables.

Grant sequence USAGE only where required.

Do not grant access to unrelated provider-managed tables.

Review PUBLIC privileges and role memberships to ensure that
they do not undermine these restrictions.

Do not grant runtime write access to __EFMigrationsHistory.

## Migration workflow

1. Generate an EF Core migration SQL script.
2. Review schema changes and possible data loss.
3. Test against an isolated PostgreSQL database.
4. Create and verify a recoverable backup.
5. Apply the approved script using the migration identity.
6. Review permissions on newly created objects.
7. Verify constraints, indexes and migration history.
8. Deploy the API using the restricted runtime identity.
9. Verify readiness and application workflows.

The application must not run automatic production migrations.

Keep migration credentials separate from application secrets.

Exact database grants depend on the selected hosting provider
and must be reviewed before execution.

## Verification

The production deployment must confirm:

- TLS connectivity and certificate hostname validation.
- Runtime role permissions.
- Rejection of runtime schema modifications.
- Successful application CRUD operations.
- Database migration state and recovery readiness.

Production integration tests replace the database service with an
isolated local PostgreSQL instance. They do not prove that the
deployed database's TLS certificate or role permissions are valid.
