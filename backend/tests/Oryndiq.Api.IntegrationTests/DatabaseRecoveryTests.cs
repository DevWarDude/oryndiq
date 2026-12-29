using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Events.Dtos;
using Oryndiq.Api.Features.Sites.Entities;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Testcontainers.PostgreSql;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class DatabaseRecoveryTests
{
    private const string SourceDatabase =
        "oryndiq_integration_tests";

    private const string RestoreDatabase =
        "oryndiq_restore_tests";

    [Fact]
    public async Task MigratedSchema_SurvivesBackupAndRestore()
    {
        await using var postgres =
            new PostgreSqlBuilder("postgres:17")
                .WithDatabase(SourceDatabase)
                .WithUsername("oryndiq_test")
                .WithPassword(Guid.NewGuid().ToString("N"))
                .Build();

        await postgres.StartAsync();

        var sourceConnection =
            postgres.GetConnectionString();

        Assert.Equal(
            SourceDatabase,
            new NpgsqlConnectionStringBuilder(
                sourceConnection).Database);

        await using var factory =
            new OryndiqTestFactory(sourceConnection);

        Guid trackingId;

        await using (var scope =
            factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            Assert.Equal(
                sourceConnection,
                db.Database.GetConnectionString());

            await db.Database.MigrateAsync();

            var applied =
                (await db.Database.GetAppliedMigrationsAsync())
                    .ToArray();

            Assert.NotEmpty(applied);

            Assert.Equal(
                db.Database.GetMigrations().ToArray(),
                applied);

            Assert.Empty(
                await db.Database.GetPendingMigrationsAsync());

            Assert.False(
                db.Database.HasPendingModelChanges());

            var users = scope.ServiceProvider
                .GetRequiredService<UserManager<ApplicationUser>>();

            var user = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = "recovery@example.test",
                Email = "recovery@example.test",
                EmailConfirmed = true
            };

            Assert.True(
                (await users.CreateAsync(
                    user,
                    "Recovery test account passphrase")).Succeeded);

            var first = new Site
            {
                Id = Guid.CreateVersion7(),
                OwnerId = user.Id,
                Name = "Primary website",
                Domain = "example.com",
                PublicTrackingId = Guid.NewGuid(),
                IsActive = true,
                CreatedAt = DateTimeOffset.UtcNow
            };

            var second = new Site
            {
                Id = Guid.CreateVersion7(),
                OwnerId = user.Id,
                Name = "Second website",
                Domain = "other.example.test",
                PublicTrackingId = Guid.NewGuid(),
                IsActive = true,
                CreatedAt = DateTimeOffset.UtcNow
            };

            db.Sites.AddRange(first, second);

            await db.SaveChangesAsync();

            trackingId = first.PublicTrackingId;
        }

        // Create analytics through the actual ingestion endpoint.
        using (var client = factory.CreateClient())
        {
            var evt = new IngestEventRequest(
                trackingId,
                Guid.NewGuid(),
                Guid.NewGuid(),
                "pageview",
                "/one",
                null,
                null,
                DateTimeOffset.UtcNow);

            using var first = await client.PostAsJsonAsync(
                "/api/events",
                evt);

            Assert.Equal(
                HttpStatusCode.NoContent,
                first.StatusCode);

            using var second = await client.PostAsJsonAsync(
                "/api/events",
                evt with
                {
                    ClientEventId = Guid.NewGuid(),
                    Path = "/two"
                });

            Assert.Equal(
                HttpStatusCode.NoContent,
                second.StatusCode);
        }

        await using (var scope =
            factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            Assert.Equal(1, await db.Users.CountAsync());
            Assert.Equal(2, await db.Sites.CountAsync());
            Assert.Equal(1, await db.Sessions.CountAsync());
            Assert.Equal(2, await db.Events.CountAsync());
        }

        string originalSnapshot;

        await using (var connection =
            new NpgsqlConnection(sourceConnection))
        {
            await connection.OpenAsync();

            originalSnapshot =
                await ReadSnapshot(connection);

            await VerifyIntegrity(connection);

            Assert.Equal(
                originalSnapshot,
                await ReadSnapshot(connection));
        }

        // 9.4.5: Perform an actual logical backup and restore.
        async Task RunPostgresCommand(params string[] arguments)
        {
            var result =
                await postgres.ExecAsync(arguments);

            Assert.True(
                result.ExitCode == 0,
                $"{arguments[0]} failed: {result.Stderr}");
        }

        const string archive =
            "/tmp/oryndiq-recovery.dump";

        await RunPostgresCommand(
            "pg_dump",
            "--username=oryndiq_test",
            $"--dbname={SourceDatabase}",
            "--format=custom",
            $"--file={archive}");

        await RunPostgresCommand(
            "pg_restore",
            "--list",
            archive);

        await RunPostgresCommand(
            "createdb",
            "--username=oryndiq_test",
            "--template=template0",
            RestoreDatabase);

        await RunPostgresCommand(
            "pg_restore",
            "--username=oryndiq_test",
            $"--dbname={RestoreDatabase}",
            "--no-owner",
            "--no-privileges",
            "--single-transaction",
            "--exit-on-error",
            archive);

        var restoredConnection =
            new NpgsqlConnectionStringBuilder(
                sourceConnection)
            {
                Database = RestoreDatabase
            }.ConnectionString;

        await using var restored =
            new NpgsqlConnection(restoredConnection);

        await restored.OpenAsync();

        // The original rows and migration history must match.
        Assert.Equal(
            originalSnapshot,
            await ReadSnapshot(restored));

        // Restored integrity constraints and indexes must work.
        await VerifyIntegrity(restored);

        Assert.Equal(
            originalSnapshot,
            await ReadSnapshot(restored));
    }

    private static async Task<string> ReadSnapshot(
        NpgsqlConnection connection)
    {
        const string sql = """
            SELECT jsonb_build_object(
                'users', (
                    SELECT jsonb_agg(to_jsonb(t) ORDER BY t."Id")
                    FROM "AspNetUsers" t
                ),
                'sites', (
                    SELECT jsonb_agg(to_jsonb(t) ORDER BY t."Id")
                    FROM "Sites" t
                ),
                'sessions', (
                    SELECT jsonb_agg(to_jsonb(t) ORDER BY t."Id")
                    FROM "Sessions" t
                ),
                'events', (
                    SELECT jsonb_agg(to_jsonb(t) ORDER BY t."Id")
                    FROM "Events" t
                ),
                'migrations', (
                    SELECT jsonb_agg(
                        to_jsonb(t) ORDER BY t."MigrationId")
                    FROM "__EFMigrationsHistory" t
                )
            )::text;
            """;

        await using var command =
            new NpgsqlCommand(sql, connection);

        return Assert.IsType<string>(
            await command.ExecuteScalarAsync());
    }

    private static async Task VerifyIntegrity(
        NpgsqlConnection connection)
    {
        await AssertIndex(
            connection,
            "Sites",
            "IX_Sites_PublicTrackingId",
            true,
            "PublicTrackingId");

        await AssertIndex(
            connection,
            "Sites",
            "IX_Sites_OwnerId_Domain",
            true,
            "OwnerId",
            "Domain");

        await AssertIndex(
            connection,
            "Sessions",
            "IX_Sessions_SiteId_ClientSessionId",
            true,
            "SiteId",
            "ClientSessionId");

        await AssertIndex(
            connection,
            "Events",
            "IX_Events_SiteId_ClientEventId",
            true,
            "SiteId",
            "ClientEventId");

        await AssertIndex(
            connection,
            "Events",
            "IX_Events_SiteId_OccurredAt",
            false,
            "SiteId",
            "OccurredAt");

        // Duplicate public tracking identifiers are prohibited.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.UniqueViolation,
            """
            UPDATE "Sites"
            SET "PublicTrackingId" = (
                SELECT "PublicTrackingId"
                FROM "Sites"
                WHERE "Domain" = 'example.com'
            )
            WHERE "Domain" = 'other.example.test';
            """);

        // An owner cannot register the same domain twice.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.UniqueViolation,
            """
            UPDATE "Sites"
            SET "Domain" = 'example.com'
            WHERE "Domain" = 'other.example.test';
            """);

        // Duplicate client event identifiers are prohibited.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.UniqueViolation,
            """
            UPDATE "Events"
            SET "ClientEventId" = (
                SELECT "ClientEventId"
                FROM "Events"
                WHERE "Path" = '/one'
            )
            WHERE "Path" = '/two';
            """);

        // Duplicate client sessions are prohibited.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.UniqueViolation,
            """
            INSERT INTO "Sessions" (
                "Id", "SiteId", "ClientSessionId",
                "StartedAt", "LastSeenAt"
            )
            SELECT
                gen_random_uuid(),
                "SiteId", "ClientSessionId",
                "StartedAt", "LastSeenAt"
            FROM "Sessions";
            """);

        // Events cannot reference sessions belonging to another site.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.ForeignKeyViolation,
            """
            UPDATE "Events"
            SET "SiteId" = (
                SELECT "Id"
                FROM "Sites"
                WHERE "Domain" = 'other.example.test'
            )
            WHERE "Path" = '/one';
            """);

        // Invalid event types are rejected.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.CheckViolation,
            """
            UPDATE "Events"
            SET "EventType" = 'invalid'
            WHERE "Path" = '/one';
            """);

        // Custom events require names.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.CheckViolation,
            """
            UPDATE "Events"
            SET "EventType" = 'custom',
                "EventName" = NULL
            WHERE "Path" = '/one';
            """);

        // Pageviews must not have custom event names.
        await ExpectViolation(
            connection,
            PostgresErrorCodes.CheckViolation,
            """
            UPDATE "Events"
            SET "EventName" = 'invalid_pageview_name'
            WHERE "Path" = '/one';
            """);
    }

    private static async Task ExpectViolation(
        NpgsqlConnection connection,
        string expectedCode,
        string sql)
    {
        await using var command =
            new NpgsqlCommand(sql, connection);

        var exception =
            await Assert.ThrowsAsync<PostgresException>(
                async () =>
                {
                    await command.ExecuteNonQueryAsync();
                });

        Assert.Equal(
            expectedCode,
            exception.SqlState);
    }

    private static async Task AssertIndex(
        NpgsqlConnection connection,
        string table,
        string index,
        bool unique,
        params string[] columns)
    {
        const string sql = """
            SELECT EXISTS (
                SELECT 1
                FROM pg_index i
                JOIN pg_class idx
                    ON idx.oid = i.indexrelid
                JOIN pg_class tbl
                    ON tbl.oid = i.indrelid
                JOIN pg_namespace ns
                    ON ns.oid = tbl.relnamespace
                WHERE ns.nspname = 'public'
                  AND tbl.relname = @table
                  AND idx.relname = @index
                  AND i.indisvalid
                  AND i.indisready
                  AND i.indisunique = @isUnique
                  AND i.indpred IS NULL
                  AND ARRAY(
                      SELECT replace(
                          pg_get_indexdef(
                              i.indexrelid, pos, true),
                          '"', '')
                      FROM generate_series(
                          1, i.indnkeyatts::int
                      ) AS key_positions(pos)
                  ) = @columns
            );
            """;

        await using var command =
            new NpgsqlCommand(sql, connection);

        command.Parameters.AddWithValue(
            "table", table);

        command.Parameters.AddWithValue(
            "index", index);

        command.Parameters.AddWithValue(
            "isUnique", unique);

        command.Parameters.AddWithValue(
            "columns", columns);

        Assert.True(
            (bool)(await command.ExecuteScalarAsync())!,
            $"Missing or invalid index: {index}");
    }
}
