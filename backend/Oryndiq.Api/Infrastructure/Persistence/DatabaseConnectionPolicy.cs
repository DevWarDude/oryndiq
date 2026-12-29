using Npgsql;

namespace Oryndiq.Api.Infrastructure.Persistence;

public static class DatabaseConnectionPolicy
{
    public const int MaximumProductionPoolSize = 24;

    public static string Resolve(
        string? connectionString,
        bool isDevelopment)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "Database connection string is missing.");
        }

        if (isDevelopment)
        {
            return connectionString;
        }

        NpgsqlConnectionStringBuilder settings;

        try
        {
            settings = new NpgsqlConnectionStringBuilder(
                connectionString);
        }
        catch (Exception exception)
            when (exception is ArgumentException
                or FormatException
                or OverflowException)
        {
            // Do not expose connection string values.
            throw new InvalidOperationException(
                "Database connection configuration is invalid.");
        }

        if (string.IsNullOrWhiteSpace(settings.Host) ||
            string.IsNullOrWhiteSpace(settings.Database) ||
            string.IsNullOrWhiteSpace(settings.Username) ||
            Uri.CheckHostName(settings.Host) ==
                UriHostNameType.Unknown)
        {
            throw new InvalidOperationException(
                "A valid database host, database name and username are required.");
        }

        if (settings.SslMode != SslMode.VerifyFull)
        {
            throw new InvalidOperationException(
                "Production database connections require SSL Mode=VerifyFull.");
        }

        // Require certificate-validated TLS rather than GSS encryption.
        settings.GssEncryptionMode = GssEncryptionMode.Disable;

        settings.Pooling = true;
        settings.MinPoolSize = 0;

        settings.MaxPoolSize = Math.Min(
            settings.MaxPoolSize,
            MaximumProductionPoolSize);

        settings.PersistSecurityInfo = false;
        settings.IncludeErrorDetail = false;
        settings.LogParameters = false;
        settings.NoResetOnClose = false;

        return settings.ConnectionString;
    }
}
