using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Features.Events;
using Oryndiq.Api.Features.Events.Security;
using Oryndiq.Api.Infrastructure.Persistence;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class TrackerDeliveryTests
{
    [Theory]
    [InlineData("")]
    [InlineData("yes")]
    [InlineData("1")]
    public void InvalidActivationConfiguration_IsRejected(
        string value)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["Tracker:EnablePublicIngestion"] = value
                })
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            TrackerDelivery.IsEnabled(configuration, false));
    }

    [Fact]
    public void Tracker_IsDisabledByDefaultOutsideDevelopment()
    {
        var configuration = new ConfigurationBuilder().Build();

        Assert.False(
            TrackerDelivery.IsEnabled(configuration, false));

        Assert.True(
            TrackerDelivery.IsEnabled(configuration, true));
    }

    [Fact]
    public void Production_RequiresAValidScriptArtifact()
    {
        var directory =
            Directory.CreateTempSubdirectory("oryndiq-tracker-");

        try
        {
            var empty = Path.Combine(
                directory.FullName, "empty.js");

            File.WriteAllText(empty, "");

            var invalidPaths = new string?[]
            {
                null,
                "tracker.js",
                empty,
                Path.Combine(directory.FullName, "missing.js")
            };

            foreach (var invalidPath in invalidPaths)
            {
                var configuration = new ConfigurationBuilder()
                    .AddInMemoryCollection(
                        new Dictionary<string, string?>
                        {
                            ["Tracker:ScriptPath"] = invalidPath
                        })
                    .Build();

                Assert.Throws<InvalidOperationException>(() =>
                    TrackerDelivery.ResolveScriptPath(
                        configuration,
                        false,
                        directory.FullName));
            }
        }
        finally
        {
            directory.Delete(true);
        }
    }

    [Fact]
    public async Task DisabledTracker_DoesNotExposeRoutes()
    {
        await using var app = await CreateApp(false, null);

        using var client = app.GetTestClient();

        client.BaseAddress =
            new Uri("https://tracker.example.test");

        using var script =
            await client.GetAsync("/tracker.js");

        Assert.Equal(HttpStatusCode.NotFound, script.StatusCode);

        using var preflight =
            await Preflight(client, "https://example.com");

        Assert.Equal(
            HttpStatusCode.NotFound,
            preflight.StatusCode);
    }

    [Fact]
    public async Task EnabledTracker_ServesScriptAndHandlesCors()
    {
        var directory =
            Directory.CreateTempSubdirectory("oryndiq-tracker-");

        try
        {
            var scriptPath = Path.Combine(
                directory.FullName, "tracker.js");

            const string scriptBody =
                "console.log('Oryndiq test tracker');";

            File.WriteAllText(scriptPath, scriptBody);

            await using var app =
                await CreateApp(true, scriptPath);

            using var client = app.GetTestClient();

            client.BaseAddress =
                new Uri("https://tracker.example.test");

            using var script =
                await client.GetAsync("/tracker.js");

            Assert.Equal(HttpStatusCode.OK, script.StatusCode);

            Assert.Equal(
                "application/javascript",
                script.Content.Headers.ContentType?.MediaType);

            Assert.Equal(
                scriptBody,
                await script.Content.ReadAsStringAsync());

            Assert.True(script.Headers.CacheControl?.NoStore);

            Assert.Equal(
                "nosniff",
                Assert.Single(
                    script.Headers.GetValues(
                        "X-Content-Type-Options")));

            using var allowed =
                await Preflight(client, "https://example.com");

            Assert.Equal(
                HttpStatusCode.NoContent,
                allowed.StatusCode);

            Assert.Equal(
                "https://example.com",
                Assert.Single(
                    allowed.Headers.GetValues(
                        "Access-Control-Allow-Origin")));

            Assert.Contains(
                "POST",
                string.Join(",",
                    allowed.Headers.GetValues(
                        "Access-Control-Allow-Methods")));

            Assert.Contains(
                "content-type",
                string.Join(",",
                    allowed.Headers.GetValues(
                        "Access-Control-Allow-Headers")),
                StringComparison.OrdinalIgnoreCase);

            Assert.False(
                allowed.Headers.Contains(
                    "Access-Control-Allow-Credentials"));

            using var insecureOrigin =
                await Preflight(client, "http://example.com");

            Assert.False(
                insecureOrigin.Headers.Contains(
                    "Access-Control-Allow-Origin"));

            using var opaqueOrigin =
                await Preflight(client, "null");

            Assert.False(
                opaqueOrigin.Headers.Contains(
                    "Access-Control-Allow-Origin"));

            using var privateRequest = new HttpRequestMessage(
                HttpMethod.Get,
                "/private-test");

            privateRequest.Headers.TryAddWithoutValidation(
                "Origin", "https://example.com");

            using var privateResponse =
                await client.SendAsync(privateRequest);

            Assert.False(
                privateResponse.Headers.Contains(
                    "Access-Control-Allow-Origin"));

            using var insecureRequest = await client.GetAsync(
                "http://tracker.example.test/tracker.js");

            Assert.Equal(
                HttpStatusCode.BadRequest,
                insecureRequest.StatusCode);
        }
        finally
        {
            directory.Delete(true);
        }
    }

    private static async Task<HttpResponseMessage> Preflight(
        HttpClient client,
        string origin)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Options,
            "/api/events");

        request.Headers.TryAddWithoutValidation(
            "Origin", origin);

        request.Headers.TryAddWithoutValidation(
            "Access-Control-Request-Method", "POST");

        request.Headers.TryAddWithoutValidation(
            "Access-Control-Request-Headers", "content-type");

        return await client.SendAsync(request);
    }

    private static async Task<WebApplication> CreateApp(
        bool enabled,
        string? scriptPath)
    {
        var builder = WebApplication.CreateBuilder(
            new WebApplicationOptions
            {
                EnvironmentName = "Production",
                Args = []
            });

        builder.WebHost.UseTestServer();

        builder.Configuration.AddInMemoryCollection(
            new Dictionary<string, string?>
            {
                ["Tracker:EnablePublicIngestion"] =
                    enabled ? "true" : "false",

                ["Tracker:ScriptPath"] = scriptPath
            });

        // These delivery tests do not access PostgreSQL.
        builder.Services.AddDbContext<OryndiqDbContext>(options =>
            options.UseNpgsql(
                "Host=127.0.0.1;Port=1;Database=tracker_test;" +
                "Username=test;Password=test"));

        builder.Services.AddSingleton(
            new TrackerOriginPolicy(false));

        builder.Services.AddSingleton(
            _ => new TrackerIngestionLimits());

        builder.Services.AddOryndiqTrackerCors();

        builder.Services.AddRateLimiter(options =>
        {
            options.AddPolicy<
                string, EventIngestionRateLimitPolicy>(
                    EventIngestionRateLimitPolicy.Name);
        });

        var app = builder.Build();

        app.UseOryndiqTrackerTransport(false);
        app.UseRouting();
        app.UseCors();
        app.UseRateLimiter();
        app.UseMiddleware<TrackerConcurrencyMiddleware>();

        app.MapGet("/private-test", () => Results.Ok());
        app.MapEventEndpoints();

        await app.StartAsync();

        return app;
    }
}
