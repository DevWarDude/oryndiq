using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Events.Dtos;
using Oryndiq.Api.Features.Sites.Entities;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class ProductionTrackerFlowTests
{
    private const string TrackerOrigin =
        "https://tracker.example.test";

    private const string WebsiteOrigin =
        "https://example.com";

    [Fact]
    public async Task ProductionTracker_EnforcesSecurityAndPreservesData()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        string connectionString;
        Guid trackingId;
        Guid pausedTrackingId;

        // Create test websites in the isolated database.
        await using (var scope =
            environment.Factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            connectionString =
                db.Database.GetConnectionString()!;

            var users = scope.ServiceProvider
                .GetRequiredService<UserManager<ApplicationUser>>();

            var user = new ApplicationUser
            {
                Id = Guid.NewGuid(),
                UserName = "tracker-regression@example.test",
                Email = "tracker-regression@example.test",
                EmailConfirmed = true
            };

            Assert.True(
                (await users.CreateAsync(user)).Succeeded);

            var active = new Site
            {
                Id = Guid.CreateVersion7(),
                OwnerId = user.Id,
                Name = "Active website",
                Domain = "example.com",
                PublicTrackingId = Guid.NewGuid(),
                IsActive = true,
                CreatedAt = DateTimeOffset.UtcNow
            };

            var paused = new Site
            {
                Id = Guid.CreateVersion7(),
                OwnerId = user.Id,
                Name = "Paused website",
                Domain = "paused.example.test",
                PublicTrackingId = Guid.NewGuid(),
                IsActive = false,
                CreatedAt = DateTimeOffset.UtcNow
            };

            db.Sites.AddRange(active, paused);

            await db.SaveChangesAsync();

            trackingId = active.PublicTrackingId;
            pausedTrackingId = paused.PublicTrackingId;
        }

        var directory =
            Directory.CreateTempSubdirectory(
                "oryndiq-production-tracker-");

        try
        {
            var settings = ProductionTestFactory.CreateSettings(
                directory,
                "https://oryndiq.example.test");

            var scriptPath = Path.Combine(
                directory.FullName,
                "tracker.js");

            const string scriptBody =
                "console.log('tracker regression artifact');";

            File.WriteAllText(scriptPath, scriptBody);

            settings["Tracker:EnablePublicIngestion"] = "true";
            settings["Tracker:ScriptPath"] = scriptPath;

            var evt = new IngestEventRequest(
                trackingId,
                Guid.NewGuid(),
                Guid.NewGuid(),
                "pageview",
                "/products",
                null,
                null,
                DateTimeOffset.UtcNow);

            await using (var factory = new ProductionTestFactory(
                connectionString, settings, false))
            {
                await AssertIsolatedDatabase(
                    factory, connectionString);

                using var client = CreateClient(factory);

                // 1. Verify SDK delivery.
                using var script =
                    await client.GetAsync("/tracker.js");

                Assert.Equal(HttpStatusCode.OK, script.StatusCode);

                Assert.Equal(
                    scriptBody,
                    await script.Content.ReadAsStringAsync());

                Assert.Equal(
                    "application/javascript",
                    script.Content.Headers.ContentType?.MediaType);

                // 2. Verify browser CORS preflight.
                using var preflight = new HttpRequestMessage(
                    HttpMethod.Options, "/api/events");

                preflight.Headers.TryAddWithoutValidation(
                    "Origin", WebsiteOrigin);

                preflight.Headers.TryAddWithoutValidation(
                    "Access-Control-Request-Method", "POST");

                preflight.Headers.TryAddWithoutValidation(
                    "Access-Control-Request-Headers",
                    "content-type");

                using var preflightResponse =
                    await client.SendAsync(preflight);

                Assert.Equal(
                    HttpStatusCode.NoContent,
                    preflightResponse.StatusCode);

                Assert.Equal(
                    WebsiteOrigin,
                    Assert.Single(
                        preflightResponse.Headers.GetValues(
                            "Access-Control-Allow-Origin")));

                Assert.False(
                    preflightResponse.Headers.Contains(
                        "Access-Control-Allow-Credentials"));

                // 3. Reject insecure transport.
                using var insecureClient =
                    CreateClient(factory, secure: false);

                using var insecure = await Send(
                    insecureClient, evt, WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.BadRequest,
                    insecure.StatusCode);

                // 4. Reject missing and insecure origins.
                using var missing = await Send(client, evt, null);

                Assert.Equal(
                    HttpStatusCode.Forbidden,
                    missing.StatusCode);

                using var insecureOrigin = await Send(
                    client, evt, "http://example.com");

                Assert.Equal(
                    HttpStatusCode.Forbidden,
                    insecureOrigin.StatusCode);

                Assert.False(
                    insecureOrigin.Headers.Contains(
                        "Access-Control-Allow-Origin"));

                // 5. Reject unrelated domains and unknown IDs.
                using var wrongDomain = await Send(
                    client, evt, "https://another.example");

                Assert.Equal(
                    HttpStatusCode.NotFound,
                    wrongDomain.StatusCode);

                using var unknownSite = await Send(
                    client,
                    evt with { PublicTrackingId = Guid.NewGuid() },
                    WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.NotFound,
                    unknownSite.StatusCode);

                // 6. Reject paused websites.
                using var paused = await Send(
                    client,
                    evt with { PublicTrackingId = pausedTrackingId },
                    "https://paused.example.test");

                Assert.Equal(
                    HttpStatusCode.NotFound,
                    paused.StatusCode);

                // 7. Reject paths containing private query data.
                using var invalidPath = await Send(
                    client,
                    evt with { Path = "/products?token=private" },
                    WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.BadRequest,
                    invalidPath.StatusCode);

                await AssertCounts(factory, 0, 0);

                // 8. Accept valid requests without authentication.
                using var accepted = await Send(
                    client, evt, WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.NoContent,
                    accepted.StatusCode);

                Assert.Equal(
                    WebsiteOrigin,
                    Assert.Single(
                        accepted.Headers.GetValues(
                            "Access-Control-Allow-Origin")));

                Assert.False(
                    accepted.Headers.Contains("Set-Cookie"));

                // 9. Duplicate requests must not duplicate records.
                using var duplicate = await Send(
                    client, evt, WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.NoContent,
                    duplicate.StatusCode);

                await AssertCounts(factory, 1, 1);

                // 10. Accept a custom event in the same session.
                var custom = evt with
                {
                    ClientEventId = Guid.NewGuid(),
                    EventType = "custom",
                    EventName = "purchase_clicked"
                };

                using var customResponse = await Send(
                    client, custom, WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.NoContent,
                    customResponse.StatusCode);

                await AssertCounts(factory, 2, 1);
            }

            // Fresh host provides a fresh process-local IP budget.
            await using (var factory = new ProductionTestFactory(
                connectionString, settings, false))
            {
                await AssertIsolatedDatabase(
                    factory, connectionString);

                using var client = CreateClient(factory);

                // Invalid requests also consume IP permits.
                for (var attempt = 0; attempt < 120; attempt++)
                {
                    using var rejected = await Send(
                        client, evt, "http://example.com");

                    Assert.Equal(
                        HttpStatusCode.Forbidden,
                        rejected.StatusCode);
                }

                var freshEvent = evt with
                {
                    ClientEventId = Guid.NewGuid()
                };

                using var limited = await Send(
                    client, freshEvent, WebsiteOrigin);

                Assert.Equal(
                    HttpStatusCode.TooManyRequests,
                    limited.StatusCode);

                Assert.True(
                    int.TryParse(
                        Assert.Single(
                            limited.Headers.GetValues("Retry-After")),
                        out var seconds));

                Assert.True(seconds > 0);

                // Rate-limited requests cannot write analytics.
                await AssertCounts(factory, 2, 1);
            }
        }
        finally
        {
            directory.Delete(true);
        }
    }

    private static HttpClient CreateClient(
        ProductionTestFactory factory,
        bool secure = true)
    {
        return factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                BaseAddress = new Uri(
                    secure
                        ? TrackerOrigin
                        : "http://tracker.example.test"),

                HandleCookies = false,
                AllowAutoRedirect = false
            });
    }

    private static async Task<HttpResponseMessage> Send(
        HttpClient client,
        IngestEventRequest evt,
        string? origin)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "/api/events")
        {
            Content = JsonContent.Create(evt)
        };

        if (origin is not null)
        {
            request.Headers.TryAddWithoutValidation(
                "Origin", origin);
        }

        return await client.SendAsync(request);
    }

    private static async Task AssertIsolatedDatabase(
        ProductionTestFactory factory,
        string expected)
    {
        await using var scope =
            factory.Services.CreateAsyncScope();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        Assert.Equal(
            expected,
            db.Database.GetConnectionString());
    }

    private static async Task AssertCounts(
        ProductionTestFactory factory,
        int expectedEvents,
        int expectedSessions)
    {
        await using var scope =
            factory.Services.CreateAsyncScope();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        Assert.Equal(
            expectedEvents,
            await db.Events.CountAsync());

        Assert.Equal(
            expectedSessions,
            await db.Sessions.CountAsync());
    }
}
