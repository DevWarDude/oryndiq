using Npgsql;
using Oryndiq.Api.Infrastructure.Persistence;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class DatabaseConnectionPolicyTests
{
    private const string BaseConnection =
        "Host=database.example.test;" +
        "Database=oryndiq;" +
        "Username=oryndiq_runtime;" +
        "Password=test-only-password";

    [Fact]
    public void Development_PreservesLocalConfiguration()
    {
        const string connection =
            "Host=localhost;Database=oryndiq;Username=local";

        Assert.Equal(
            connection,
            DatabaseConnectionPolicy.Resolve(connection, true));

        Assert.Throws<InvalidOperationException>(() =>
            DatabaseConnectionPolicy.Resolve(null, true));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Disable")]
    [InlineData("Allow")]
    [InlineData("Prefer")]
    [InlineData("Require")]
    [InlineData("VerifyCA")]
    public void Production_RejectsInsufficientTls(string? mode)
    {
        var connection = mode is null
            ? BaseConnection
            : $"{BaseConnection};SSL Mode={mode}";

        Assert.Throws<InvalidOperationException>(() =>
            DatabaseConnectionPolicy.Resolve(connection, false));
    }

    [Fact]
    public void Production_EnforcesSecureConnectionSettings()
    {
        var connection =
            BaseConnection +
            ";SSL Mode=VerifyFull" +
            ";Maximum Pool Size=100" +
            ";Minimum Pool Size=5" +
            ";Include Error Detail=true" +
            ";Log Parameters=true" +
            ";Persist Security Info=true" +
            ";No Reset On Close=true";

        var resolved = DatabaseConnectionPolicy.Resolve(
            connection,
            false);

        var settings =
            new NpgsqlConnectionStringBuilder(resolved);

        Assert.Equal(SslMode.VerifyFull, settings.SslMode);

        Assert.Equal(
            GssEncryptionMode.Disable,
            settings.GssEncryptionMode);

        Assert.True(settings.Pooling);
        Assert.Equal(0, settings.MinPoolSize);
        Assert.Equal(24, settings.MaxPoolSize);

        Assert.False(settings.IncludeErrorDetail);
        Assert.False(settings.LogParameters);
        Assert.False(settings.PersistSecurityInfo);
        Assert.False(settings.NoResetOnClose);

        Assert.Equal(
            "database.example.test",
            settings.Host);

        Assert.Equal(
            "oryndiq_runtime",
            settings.Username);

        var smaller = new NpgsqlConnectionStringBuilder(
            DatabaseConnectionPolicy.Resolve(
                BaseConnection +
                ";SSL Mode=VerifyFull;Maximum Pool Size=8",
                false));

        Assert.Equal(8, smaller.MaxPoolSize);
    }

    [Fact]
    public void InvalidConfiguration_DoesNotExposeCredentials()
    {
        const string secret = "sensitive-test-value";

        var exception = Assert.Throws<InvalidOperationException>(() =>
            DatabaseConnectionPolicy.Resolve(
                $"InvalidParameter={secret}",
                false));

        Assert.DoesNotContain(
            secret,
            exception.ToString());
    }

    [Fact]
    public void Production_RejectsMissingOrUnsupportedDatabaseTargets()
    {
        string[] invalidConnections =
        [
            "Database=oryndiq;Username=test;SSL Mode=VerifyFull",
            "Host=db.example.test;Username=test;SSL Mode=VerifyFull",
            "Host=db.example.test;Database=oryndiq;SSL Mode=VerifyFull",
            "Host=/var/run/postgresql;Database=oryndiq;Username=test;SSL Mode=VerifyFull",
            "Host=db1.example.test,db2.example.test;Database=oryndiq;Username=test;SSL Mode=VerifyFull"
        ];

        foreach (var connection in invalidConnections)
        {
            Assert.Throws<InvalidOperationException>(() =>
                DatabaseConnectionPolicy.Resolve(connection, false));
        }
    }
}
