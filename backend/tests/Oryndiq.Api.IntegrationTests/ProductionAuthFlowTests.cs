using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Oryndiq.Api.Infrastructure.Email;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class ProductionAuthFlowTests
{
    private const string Origin = "https://oryndiq.example.test";
    private const string Email = "production@example.test";
    private const string Password = "Original Oryndiq test password";
    private const string NewPassword = "Updated Oryndiq test password";

    [Fact]
    public async Task Authentication_SurvivesHostRecreation()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        string connectionString;

        await using (var scope =
            environment.Factory.Services.CreateAsyncScope())
        {
            connectionString = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>()
                .Database.GetConnectionString()!;
        }

        var directory =
            Directory.CreateTempSubdirectory("oryndiq-prod-auth-");

        try
        {
            var settings = CreateSettings(directory);

            // Public authentication is explicitly disabled.
            await using (var factory =
                new ProductionFactory(connectionString, settings, false))
            {
                using var client = CreateClient(factory);

                using var response = await Post(
                    client, "/api/auth/login",
                    new { email = Email, password = Password });

                Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

                using var insecure = factory.CreateClient(
                    new WebApplicationFactoryClientOptions
                    {
                        BaseAddress = new Uri("http://oryndiq.example.test"),
                        HandleCookies = false,
                        AllowAutoRedirect = false
                    });

                using var rejected =
                    await insecure.GetAsync("/api/auth/csrf");

                Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
            }

            (string Cookie, string Token) csrf;
            (Guid UserId, string Token) verification;

            // Register and generate an email verification link.
            await using (var factory =
                new ProductionFactory(connectionString, settings, true))
            {
                using var client = CreateClient(factory);

                csrf = await GetCsrf(client);

                using var missingCsrf = await Post(
                    client, "/api/auth/register",
                    new { email = Email, password = Password });

                Assert.Equal(
                    HttpStatusCode.BadRequest, missingCsrf.StatusCode);

                using var registration = await Post(
                    client, "/api/auth/register",
                    new { email = Email, password = Password },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.OK, registration.StatusCode);

                verification = ReadLink(
                    factory, "Verify email:", "/verify-email");

                using var unverified = await Post(
                    client, "/api/auth/login",
                    new { email = Email, password = Password },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(
                    HttpStatusCode.Unauthorized, unverified.StatusCode);
            }

            string authCookie;
            (Guid UserId, string Token) recovery;

            // Verify an outstanding link after recreating the host.
            await using (var factory =
                new ProductionFactory(connectionString, settings, true))
            {
                using var client = CreateClient(factory);

                using var confirmation = await Post(
                    client, "/api/auth/confirm-email",
                    new
                    {
                        userId = verification.UserId,
                        token = verification.Token
                    },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.OK, confirmation.StatusCode);

                using var login = await Post(
                    client, "/api/auth/login",
                    new { email = Email, password = Password },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.OK, login.StatusCode);

                authCookie = ReadCookie(login, "Oryndiq.Auth", "Lax");

                using var forgot = await Post(
                    client, "/api/auth/forgot-password",
                    new { email = Email },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.OK, forgot.StatusCode);

                recovery = ReadLink(
                    factory, "Reset password:", "/reset-password");

                Assert.Equal(verification.UserId, recovery.UserId);
            }

            // Verify cookie and recovery-token persistence.
            await using (var factory =
                new ProductionFactory(connectionString, settings, true))
            {
                using var client = CreateClient(factory);

                using var meRequest = new HttpRequestMessage(
                    HttpMethod.Get, "/api/auth/me");

                meRequest.Headers.TryAddWithoutValidation(
                    "Cookie", authCookie);

                using var me = await client.SendAsync(meRequest);

                Assert.Equal(HttpStatusCode.OK, me.StatusCode);

                using var identity = JsonDocument.Parse(
                    await me.Content.ReadAsStringAsync());

                Assert.Equal(
                    verification.UserId,
                    identity.RootElement.GetProperty("id").GetGuid());

                var resetBody = new
                {
                    userId = recovery.UserId,
                    token = recovery.Token,
                    newPassword = NewPassword
                };

                using var reset = await Post(
                    client, "/api/auth/reset-password",
                    resetBody, csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.OK, reset.StatusCode);

                using var replay = await Post(
                    client, "/api/auth/reset-password",
                    resetBody, csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.BadRequest, replay.StatusCode);

                using var oldLogin = await Post(
                    client, "/api/auth/login",
                    new { email = Email, password = Password },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(
                    HttpStatusCode.Unauthorized, oldLogin.StatusCode);

                using var newLogin = await Post(
                    client, "/api/auth/login",
                    new { email = Email, password = NewPassword },
                    csrf.Cookie, csrf.Token);

                Assert.Equal(HttpStatusCode.OK, newLogin.StatusCode);

                var newCookie = ReadCookie(
                    newLogin, "Oryndiq.Auth", "Lax");

                using var invalidLogout = await Post(
                    client, "/api/auth/logout", null, newCookie);

                Assert.Equal(
                    HttpStatusCode.BadRequest, invalidLogout.StatusCode);

                var authenticatedCsrf = await GetCsrf(client, newCookie);

                using var logout = await Post(
                    client, "/api/auth/logout", null,
                    $"{newCookie}; {authenticatedCsrf.Cookie}",
                    authenticatedCsrf.Token);

                Assert.Equal(HttpStatusCode.OK, logout.StatusCode);

                Assert.Contains(
                    logout.Headers.GetValues("Set-Cookie"),
                    value => value.StartsWith(
                        "Oryndiq.Auth=;", StringComparison.Ordinal));

                using var anonymous =
                    await client.GetAsync("/api/auth/me");

                Assert.Equal(
                    HttpStatusCode.Unauthorized, anonymous.StatusCode);
            }
        }
        finally
        {
            directory.Delete(true);
        }
    }

    private static Dictionary<string, string?> CreateSettings(
        DirectoryInfo directory)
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
            ["AuthLinks:WebOrigin"] = Origin,
            ["TransactionalEmail:Host"] = "smtp.example.test",
            ["TransactionalEmail:Port"] = "587",
            ["TransactionalEmail:Username"] = "test",
            ["TransactionalEmail:Password"] = "test-only-password",
            ["TransactionalEmail:FromAddress"] = "noreply@example.test",
            ["TransactionalEmail:FromName"] = "Oryndiq Test"
        };
    }

    private static HttpClient CreateClient(ProductionFactory factory)
    {
        return factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri(Origin),
            HandleCookies = false,
            AllowAutoRedirect = false
        });
    }

    private static async Task<(string Cookie, string Token)> GetCsrf(
        HttpClient client, string? authCookie = null)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get, "/api/auth/csrf");

        if (authCookie is not null)
            request.Headers.TryAddWithoutValidation("Cookie", authCookie);

        using var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var json = JsonDocument.Parse(
            await response.Content.ReadAsStringAsync());

        return (
            ReadCookie(response, "Oryndiq.Csrf", "Strict"),
            json.RootElement.GetProperty("token").GetString()!
        );
    }

    private static string ReadCookie(
        HttpResponseMessage response, string name, string sameSite)
    {
        var cookie = Assert.Single(
            response.Headers.GetValues("Set-Cookie"),
            value => value.StartsWith(
                name + "=", StringComparison.Ordinal));

        Assert.Contains("; secure", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("; httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains(
            $"; samesite={sameSite}",
            cookie,
            StringComparison.OrdinalIgnoreCase);

        return cookie.Split(';')[0];
    }

    private static (Guid UserId, string Token) ReadLink(
        ProductionFactory factory, string prefix, string path)
    {
        var sender = factory.Services
            .GetRequiredService<FakeEmailSender>();

        var message = Assert.Single(sender.Messages);

        Assert.Equal(Email, message.Recipient);
        Assert.DoesNotContain("User ID:", message.Body);
        Assert.DoesNotContain("Verification token:", message.Body);
        Assert.DoesNotContain("Password reset token:", message.Body);

        var line = Assert.Single(
            message.Body.Split('\n').Select(value => value.Trim()),
            value => value.StartsWith(prefix, StringComparison.Ordinal));

        var uri = new Uri(line[prefix.Length..].Trim());

        Assert.Equal(Origin, uri.GetLeftPart(UriPartial.Authority));
        Assert.Equal(path, uri.AbsolutePath);
        Assert.Empty(uri.Query);

        var parameters = QueryHelpers.ParseQuery(
            uri.Fragment.TrimStart('#'));

        Assert.Equal(2, parameters.Count);

        return (
            Guid.Parse(parameters["userId"].ToString()),
            parameters["token"].ToString()
        );
    }

    private static async Task<HttpResponseMessage> Post(
        HttpClient client, string path, object? body,
        string? cookie = null, string? csrf = null)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Post, path);

        if (body is not null)
            request.Content = JsonContent.Create(body);

        if (cookie is not null)
            request.Headers.TryAddWithoutValidation("Cookie", cookie);

        if (csrf is not null)
            request.Headers.TryAddWithoutValidation("X-CSRF-TOKEN", csrf);

        return await client.SendAsync(request);
    }

    private sealed class ProductionFactory(
        string connectionString,
        Dictionary<string, string?> settings,
        bool enabled)
        : WebApplicationFactory<Program>
    {
        protected override IHost CreateHost(IHostBuilder builder)
        {
            builder.ConfigureHostConfiguration(configuration =>
            {
                var values = new Dictionary<string, string?>(settings)
                {
                    ["ConnectionStrings:OryndiqDatabase"] = connectionString,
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
                services.RemoveAll<ITransactionalEmailSender>();
                services.AddSingleton<FakeEmailSender>();

                services.AddSingleton<ITransactionalEmailSender>(
                    provider => provider.GetRequiredService<FakeEmailSender>());
            });
        }
    }
}
