using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Infrastructure.Security;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class DataProtectionTests
{
    [Fact]
    public void Development_DoesNotRequireProductionConfiguration()
    {
        var services = new ServiceCollection();

        services.AddOryndiqDataProtection(
            new ConfigurationBuilder().Build(),
            true);
    }

    [Fact]
    public void Production_RejectsMissingConfiguration()
    {
        var services = new ServiceCollection();

        Assert.Throws<InvalidOperationException>(() =>
            services.AddOryndiqDataProtection(
                new ConfigurationBuilder().Build(),
                false));
    }

    [Fact]
    public void Production_RejectsRelativeKeyDirectory()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["DataProtection:KeyDirectory"] = "keys"
                })
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            new ServiceCollection()
                .AddOryndiqDataProtection(configuration, false));
    }

    [Fact]
    public void Production_RejectsMissingCertificate()
    {
        var directory =
            Directory.CreateTempSubdirectory("oryndiq-dp-");

        try
        {
            var configuration = new ConfigurationBuilder()
                .AddInMemoryCollection(
                    new Dictionary<string, string?>
                    {
                        ["DataProtection:KeyDirectory"] =
                            directory.FullName
                    })
                .Build();

            Assert.Throws<InvalidOperationException>(() =>
                new ServiceCollection()
                    .AddOryndiqDataProtection(configuration, false));
        }
        finally
        {
            directory.Delete(true);
        }
    }

    [Fact]
    public void EncryptedKeys_SurviveServiceProviderRestart()
    {
        var directory =
            Directory.CreateTempSubdirectory("oryndiq-dp-");

        try
        {
            var keyDirectory = Directory.CreateDirectory(
                Path.Combine(directory.FullName, "keys"));

            var certificatePath = Path.Combine(
                directory.FullName,
                "test-certificate.pfx");

            var password = Guid.NewGuid().ToString("N");

            using var rsa = RSA.Create(2048);

            var request = new CertificateRequest(
                "CN=Oryndiq Data Protection Test",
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
                certificatePath,
                certificate.Export(
                    X509ContentType.Pfx,
                    password));

            if (!OperatingSystem.IsWindows())
            {
                File.SetUnixFileMode(
                    keyDirectory.FullName,
                    UnixFileMode.UserRead |
                    UnixFileMode.UserWrite |
                    UnixFileMode.UserExecute);

                File.SetUnixFileMode(
                    certificatePath,
                    UnixFileMode.UserRead |
                    UnixFileMode.UserWrite);
            }

            var configuration = new ConfigurationBuilder()
                .AddInMemoryCollection(
                    new Dictionary<string, string?>
                    {
                        ["DataProtection:KeyDirectory"] =
                            keyDirectory.FullName,

                        ["DataProtection:CertificatePath"] =
                            certificatePath,

                        ["DataProtection:CertificatePassword"] =
                            password
                    })
                .Build();

            string protectedValue;

            using (var first = CreateProvider(configuration))
            {
                var protector = first
                    .GetRequiredService<IDataProtectionProvider>()
                    .CreateProtector("oryndiq-test");

                protectedValue = protector.Protect(
                    "test-authentication-payload");
            }

            var keyFile = Assert.Single(
                Directory.GetFiles(
                    keyDirectory.FullName,
                    "key-*.xml"));

            Assert.Contains(
                "encryptedSecret",
                File.ReadAllText(keyFile));

            using (var second = CreateProvider(configuration))
            {
                var protector = second
                    .GetRequiredService<IDataProtectionProvider>()
                    .CreateProtector("oryndiq-test");

                Assert.Equal(
                    "test-authentication-payload",
                    protector.Unprotect(protectedValue));

                var unrelatedProtector = second
                    .GetRequiredService<IDataProtectionProvider>()
                    .CreateProtector("unrelated-purpose");

                Assert.Throws<CryptographicException>(() =>
                    unrelatedProtector.Unprotect(protectedValue));
            }
        }
        finally
        {
            directory.Delete(true);
        }
    }

    private static ServiceProvider CreateProvider(
        IConfiguration configuration)
    {
        var services = new ServiceCollection();

        services.AddLogging();

        services.AddOryndiqDataProtection(
            configuration,
            false);

        return services.BuildServiceProvider();
    }
}
