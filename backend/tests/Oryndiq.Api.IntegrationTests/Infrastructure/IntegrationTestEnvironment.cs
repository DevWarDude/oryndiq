using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Infrastructure.Persistence;
using Testcontainers.PostgreSql;

namespace Oryndiq.Api.IntegrationTests.Infrastructure;

public sealed class IntegrationTestEnvironment : IAsyncDisposable
{
    private readonly PostgreSqlContainer _postgres;

    public OryndiqTestFactory Factory { get; }

    private IntegrationTestEnvironment(
        PostgreSqlContainer postgres,
        OryndiqTestFactory factory)
    {
        _postgres = postgres;
        Factory = factory;
    }

    public static async Task<IntegrationTestEnvironment> CreateAsync()
    {
        var postgres = new PostgreSqlBuilder("postgres:17")
            .WithDatabase("oryndiq_integration_tests")
            .WithUsername("oryndiq_test")
            .WithPassword(Guid.NewGuid().ToString("N"))
            .Build();

        OryndiqTestFactory? factory = null;

        try
        {
            await postgres.StartAsync();

            var connectionString = postgres.GetConnectionString();

            factory = new OryndiqTestFactory(connectionString);

            await using var scope =
                factory.Services.CreateAsyncScope();

            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            if (!string.Equals(
                connectionString,
                db.Database.GetConnectionString(),
                StringComparison.Ordinal))
            {
                throw new InvalidOperationException(
                    "Unexpected database connection. Refusing to migrate.");
            }

            await db.Database.MigrateAsync();

            return new IntegrationTestEnvironment(
                postgres,
                factory);
        }
        catch
        {
            try
            {
                if (factory is not null)
                {
                    await factory.DisposeAsync();
                }
            }
            finally
            {
                await postgres.DisposeAsync();
            }

            throw;
        }
    }

    public async ValueTask DisposeAsync()
    {
        try
        {
            await Factory.DisposeAsync();
        }
        finally
        {
            await _postgres.DisposeAsync();
        }
    }
}
