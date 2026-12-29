using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Oryndiq.Api.Infrastructure.Email;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Npgsql;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.IntegrationTests.Infrastructure;

internal sealed class ProductionTestFactory(
    string connectionString,
    Dictionary<string, string?> settings,
    bool enabled)
    : WebApplicationFactory<Program>
{
    public static Dictionary<string, string?> CreateSettings(
        DirectoryInfo directory, string webOrigin)
    {
        var keys = Directory.CreateDirectory(
            Path.Combine(directory.FullName, "keys"));

        var path = Path.Combine(directory.FullName, "certificate.pfx");
        var password = Guid.NewGuid().ToString("N");

        using var rsa = RSA.Create(2048);

        var request = new CertificateRequest(
            "CN=Oryndiq Test",
            rsa,
            HashAlgorithmName.SHA256,
            RSASignaturePadding.Pkcs1);

        request.CertificateExtensions.Add(
            new X509KeyUsageExtension(
                X509KeyUsageFlags.KeyEncipherment |
                X509KeyUsageFlags.DataEncipherment,
                true));

        using var certificate = request.CreateSelfSigned(
            DateTimeOffset.UtcNow.AddMinutes(-5),
            DateTimeOffset.UtcNow.AddDays(1));

        File.WriteAllBytes(
            path, certificate.Export(X509ContentType.Pfx, password));

        if (!OperatingSystem.IsWindows())
        {
            File.SetUnixFileMode(
                keys.FullName,
                UnixFileMode.UserRead |
                UnixFileMode.UserWrite |
                UnixFileMode.UserExecute);

            File.SetUnixFileMode(
                path,
                UnixFileMode.UserRead |
                UnixFileMode.UserWrite);
        }

        return new()
        {
            ["DataProtection:KeyDirectory"] = keys.FullName,
            ["DataProtection:CertificatePath"] = path,
            ["DataProtection:CertificatePassword"] = password,
            ["ReverseProxy:TrustedAddress"] = "127.0.0.1",
            ["AuthLinks:WebOrigin"] = webOrigin,
            ["TransactionalEmail:Host"] = "smtp.example.test",
            ["TransactionalEmail:Port"] = "587",
            ["TransactionalEmail:Username"] = "test",
            ["TransactionalEmail:Password"] = "test-only-password",
            ["TransactionalEmail:FromAddress"] = "noreply@example.test",
            ["TransactionalEmail:FromName"] = "Oryndiq Test"
        };
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        builder.ConfigureHostConfiguration(configuration =>
        {
            var values = new Dictionary<string, string?>(settings)
            {
                ["ConnectionStrings:OryndiqDatabase"] =
                        new NpgsqlConnectionStringBuilder(connectionString)
                        {
                            SslMode = SslMode.VerifyFull
                        }.ConnectionString,
                ["Authentication:EnablePublicFlows"] =
                    enabled ? "true" : "false"
            };

            configuration.AddInMemoryCollection(values);
        });

        return base.CreateHost(builder);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");

        builder.ConfigureTestServices(services =>
        {
            // Production integration tests use isolated local
            // PostgreSQL rather than a deployed TLS database.
            var testDatabase =
                new NpgsqlConnectionStringBuilder(connectionString);

            if (testDatabase.Database != "oryndiq_integration_tests")
            {
                throw new InvalidOperationException(
                    "Production tests require the isolated test database.");
            }

            services.RemoveAll<
                IDbContextOptionsConfiguration<OryndiqDbContext>>();

            services.RemoveAll<DbContextOptions<OryndiqDbContext>>();
            services.RemoveAll<DbContextOptions>();
            services.RemoveAll<OryndiqDbContext>();

            services.AddDbContext<OryndiqDbContext>(options =>
                options.UseNpgsql(connectionString));

            services.RemoveAll<ITransactionalEmailSender>();
            services.AddSingleton<FakeEmailSender>();

            services.AddSingleton<ITransactionalEmailSender>(
                provider => provider.GetRequiredService<FakeEmailSender>());
        });
    }
}
