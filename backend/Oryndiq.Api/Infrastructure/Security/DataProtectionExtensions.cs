using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.DataProtection;

namespace Oryndiq.Api.Infrastructure.Security;

public static class DataProtectionExtensions
{
    public static IServiceCollection AddOryndiqDataProtection(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment)
    {
        if (isDevelopment)
        {
            return services;
        }

        var keyDirectory =
            configuration["DataProtection:KeyDirectory"];

        var certificatePath =
            configuration["DataProtection:CertificatePath"];

        var certificatePassword =
            configuration["DataProtection:CertificatePassword"];

        if (string.IsNullOrWhiteSpace(keyDirectory) ||
            !Path.IsPathFullyQualified(keyDirectory) ||
            !Directory.Exists(keyDirectory))
        {
            throw new InvalidOperationException(
                "An existing absolute Data Protection key directory is required.");
        }

        if (string.IsNullOrWhiteSpace(certificatePath) ||
            !Path.IsPathFullyQualified(certificatePath) ||
            !File.Exists(certificatePath) ||
            string.IsNullOrWhiteSpace(certificatePassword))
        {
            throw new InvalidOperationException(
                "A Data Protection certificate and password are required.");
        }

        if (!OperatingSystem.IsWindows())
        {
            var forbiddenPermissions =
                UnixFileMode.GroupRead |
                UnixFileMode.GroupWrite |
                UnixFileMode.GroupExecute |
                UnixFileMode.OtherRead |
                UnixFileMode.OtherWrite |
                UnixFileMode.OtherExecute;

            if ((File.GetUnixFileMode(keyDirectory) &
                    forbiddenPermissions) != 0 ||
                (File.GetUnixFileMode(certificatePath) &
                    forbiddenPermissions) != 0)
            {
                throw new InvalidOperationException(
                    "Data Protection storage must have private permissions.");
            }
        }

        var certificate =
            X509CertificateLoader.LoadPkcs12FromFile(
                certificatePath,
                certificatePassword,
                X509KeyStorageFlags.EphemeralKeySet);

        using var privateKey = certificate.GetRSAPrivateKey();

        if (privateKey is null || privateKey.KeySize < 2048)
        {
            certificate.Dispose();

            throw new InvalidOperationException(
                "Data Protection requires an RSA private key of at least 2048 bits.");
        }

        services.AddDataProtection()
            .SetApplicationName("Oryndiq.Api")
            .PersistKeysToFileSystem(
                new DirectoryInfo(keyDirectory))
            .ProtectKeysWithCertificate(certificate);

        return services;
    }
}
