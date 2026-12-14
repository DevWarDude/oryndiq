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

public sealed class EventIngestionTests
{
    [Fact]
    public async Task Events_ShouldPreventDuplicates_AndMaintainSessionTimestamps()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;
        var sites = await SeedSitesAsync(factory);

        using var client = CreateClient(factory);

        var now = GetNormalizedUtcNow();

        var first = CreateRequest(
            sites.Active.PublicTrackingId,
            now.AddMinutes(-2));

        var second = first with
        {
            ClientEventId = Guid.NewGuid(),
            Path = "/about",
            OccurredAt = now.AddMinutes(-1)
        };

        // 1. Send concurrent events, including a duplicate
        var responses = await Task.WhenAll(
            SendAsync(client, first),
            SendAsync(client, second),
            SendAsync(client, first));

        Assert.All(responses, status =>
            Assert.Equal(HttpStatusCode.NoContent, status));

        // 2. Send concurrent updates to an existing session
        var earlier = first with
        {
            ClientEventId = Guid.NewGuid(),
            Path = "/",
            OccurredAt = now.AddMinutes(-3)
        };

        var later = first with
        {
            ClientEventId = Guid.NewGuid(),
            EventType = "custom",
            EventName = "contact_clicked",
            OccurredAt = now
        };

        var additionalResponses = await Task.WhenAll(
            SendAsync(client, earlier),
            SendAsync(client, later));

        Assert.All(additionalResponses, status =>
            Assert.Equal(HttpStatusCode.NoContent, status));

        // 3. Retry an existing event with modified values
        var duplicate = first with
        {
            ClientSessionId = Guid.NewGuid(),
            Path = "/modified",
            OccurredAt = now.AddMinutes(-10)
        };

        Assert.Equal(
            HttpStatusCode.NoContent,
            await SendAsync(client, duplicate));

        // 4. Inspect actual PostgreSQL data
        await using var scope =
            factory.Services.CreateAsyncScope();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        var sessions = await db.Sessions
            .AsNoTracking()
            .ToListAsync();

        var events = await db.Events
            .AsNoTracking()
            .ToListAsync();

        // Six requests, four unique events, one session
        var session = Assert.Single(sessions);

        Assert.Equal(4, events.Count);

        Assert.Equal(
            first.ClientSessionId.GetValueOrDefault(),
            session.ClientSessionId);

        Assert.Equal(
            sites.Active.Id,
            session.SiteId);

        // 5. Verify earliest and latest timestamps
        Assert.Equal(
            now.AddMinutes(-3),
            session.StartedAt);

        Assert.Equal(
            now,
            session.LastSeenAt);

        // 6. Verify event relationships and contents
        Assert.All(events, analyticsEvent =>
        {
            Assert.Equal(
                session.Id,
                analyticsEvent.SessionId);

            Assert.Equal(
                sites.Active.Id,
                analyticsEvent.SiteId);
        });

        foreach (var expected in new[]
                 {
                     first, second, earlier, later
                 })
        {
            var stored = Assert.Single(
                events,
                analyticsEvent =>
                    analyticsEvent.ClientEventId ==
                    expected.ClientEventId.GetValueOrDefault());

            Assert.Equal(expected.Path, stored.Path);
            Assert.Equal(expected.EventType, stored.EventType);
            Assert.Equal(expected.EventName, stored.EventName);

            Assert.Equal(
                expected.OccurredAt.GetValueOrDefault(),
                stored.OccurredAt);
        }
    }

    [Fact]
    public async Task Events_ShouldValidateRequests_AndIsolateWebsites()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;
        var sites = await SeedSitesAsync(factory);

        using var client = CreateClient(factory);

        var now = GetNormalizedUtcNow();

        var request = CreateRequest(
            sites.Active.PublicTrackingId,
            now);

        // 1. Reject an unknown tracking ID
        Assert.Equal(
            HttpStatusCode.NotFound,
            await SendAsync(client, request with
            {
                PublicTrackingId = Guid.NewGuid()
            }));

        // 2. Reject an inactive website
        Assert.Equal(
            HttpStatusCode.NotFound,
            await SendAsync(client, request with
            {
                PublicTrackingId =
                    sites.Inactive.PublicTrackingId
            }));

        // 3. Reject invalid event types
        Assert.Equal(
            HttpStatusCode.BadRequest,
            await SendAsync(client, request with
            {
                EventType = "invalid"
            }));

        // 4. Reject paths containing query strings
        Assert.Equal(
            HttpStatusCode.BadRequest,
            await SendAsync(client, request with
            {
                Path = "/projects?email=test@example.com"
            }));

        // 5. Reject invalid custom events
        Assert.Equal(
            HttpStatusCode.BadRequest,
            await SendAsync(client, request with
            {
                EventType = "custom",
                EventName = null
            }));

        // 6. Reject expired timestamps
        Assert.Equal(
            HttpStatusCode.BadRequest,
            await SendAsync(client, request with
            {
                OccurredAt = now.AddHours(-25)
            }));

        // 7. Reject timestamps too far in the future
        Assert.Equal(
            HttpStatusCode.BadRequest,
            await SendAsync(client, request with
            {
                OccurredAt = now.AddMinutes(10)
            }));

        // 8. Accept a valid event
        Assert.Equal(
            HttpStatusCode.NoContent,
            await SendAsync(client, request));

        // 9. Reuse client identifiers on another website
        Assert.Equal(
            HttpStatusCode.NoContent,
            await SendAsync(client, request with
            {
                PublicTrackingId =
                    sites.Other.PublicTrackingId
            }));

        // 10. Verify database isolation
        await using var scope =
            factory.Services.CreateAsyncScope();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        var sessions = await db.Sessions
            .AsNoTracking()
            .ToListAsync();

        var events = await db.Events
            .AsNoTracking()
            .ToListAsync();

        Assert.Equal(2, sessions.Count);
        Assert.Equal(2, events.Count);

        foreach (var site in new[] { sites.Active, sites.Other })
        {
            var session = Assert.Single(
                sessions,
                item => item.SiteId == site.Id);

            var analyticsEvent = Assert.Single(
                events,
                item => item.SiteId == site.Id);

            Assert.Equal(
                session.Id,
                analyticsEvent.SessionId);

            Assert.Equal(
                request.ClientSessionId.GetValueOrDefault(),
                session.ClientSessionId);

            Assert.Equal(
                request.ClientEventId.GetValueOrDefault(),
                analyticsEvent.ClientEventId);
        }
    }

    [Fact]
    public async Task Events_ShouldEnforceRateLimits()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        using var client = CreateClient(
            environment.Factory);

        // The first 120 requests consume the available permits
        for (var i = 0; i < 120; i++)
        {
            using var response = await client.PostAsJsonAsync(
                "/api/events",
                new { });

            Assert.Equal(
                HttpStatusCode.BadRequest,
                response.StatusCode);
        }

        // The next request exceeds the limit
        using var rejected = await client.PostAsJsonAsync(
            "/api/events",
            new { });

        Assert.Equal(
            HttpStatusCode.TooManyRequests,
            rejected.StatusCode);

        Assert.NotNull(rejected.Headers.RetryAfter);

        Assert.True(
            rejected.Headers.CacheControl?.NoStore == true);
    }

    private static async Task<(Site Active, Site Other, Site Inactive)>
        SeedSitesAsync(OryndiqTestFactory factory)
    {
        await using var scope =
            factory.Services.CreateAsyncScope();

        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        var owner = new ApplicationUser
        {
            Id = Guid.CreateVersion7(),
            UserName = "analytics-owner@example.test",
            Email = "analytics-owner@example.test",
            EmailConfirmed = true
        };

        var result = await userManager.CreateAsync(
            owner,
            "Oryndiq integration test passphrase");

        Assert.True(
            result.Succeeded,
            string.Join(
                "; ",
                result.Errors.Select(error => error.Description)));

        var active = new Site
        {
            OwnerId = owner.Id,
            Name = "Active Website",
            Domain = "active.example.com",
            IsActive = true
        };

        var other = new Site
        {
            OwnerId = owner.Id,
            Name = "Other Website",
            Domain = "other.example.com",
            IsActive = true
        };

        var inactive = new Site
        {
            OwnerId = owner.Id,
            Name = "Inactive Website",
            Domain = "inactive.example.com",
            IsActive = false
        };

        db.Sites.AddRange(active, other, inactive);

        await db.SaveChangesAsync();

        return (active, other, inactive);
    }

    private static IngestEventRequest CreateRequest(
        Guid trackingId,
        DateTimeOffset occurredAt)
    {
        return new IngestEventRequest(
            PublicTrackingId: trackingId,
            ClientEventId: Guid.NewGuid(),
            ClientSessionId: Guid.NewGuid(),
            EventType: "pageview",
            Path: "/projects",
            EventName: null,
            Referrer: "google.com",
            OccurredAt: occurredAt);
    }

    private static HttpClient CreateClient(
        OryndiqTestFactory factory)
    {
        return factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = false
            });
    }

    private static async Task<HttpStatusCode> SendAsync(
        HttpClient client,
        IngestEventRequest request)
    {
        using var response = await client.PostAsJsonAsync(
            "/api/events",
            request);

        return response.StatusCode;
    }

    private static DateTimeOffset GetNormalizedUtcNow()
    {
        var now = DateTimeOffset.UtcNow;

        return now.AddTicks(
            -(now.Ticks % TimeSpan.TicksPerMicrosecond));
    }
}
