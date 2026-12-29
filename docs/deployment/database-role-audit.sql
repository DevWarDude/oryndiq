-- Run while connected as the intended runtime application role.
-- Read-only inspection. Does not change database privileges.

SELECT current_user, current_database();

SELECT
    rolname,
    rolsuper,
    rolcreatedb,
    rolcreaterole,
    rolreplication,
    rolbypassrls
FROM pg_roles
WHERE rolname = current_user;

SELECT
    has_schema_privilege(current_user, 'public', 'USAGE')
        AS schema_usage,
    has_schema_privilege(current_user, 'public', 'CREATE')
        AS schema_create;

SELECT
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

SELECT
    table_schema,
    table_name,
    privilege_type,
    is_grantable
FROM information_schema.role_table_grants
WHERE grantee = current_user
ORDER BY table_schema, table_name, privilege_type;

SELECT
    ssl,
    version,
    cipher
FROM pg_stat_ssl
WHERE pid = pg_backend_pid();
