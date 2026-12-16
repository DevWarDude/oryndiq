using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Oryndiq.Api.IntegrationTests;

public sealed class AnalyticsSummaryTests
{
    private const string Password =
        "Oryndiq analytics test passphrase";

    [Fact]
    public async Task Summary_ShouldCalculateMetrics_AndEnforceOwnership()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var sites = await SeedAsync(factory.Services);

        using var ownerClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var otherClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var anonymousClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = false,
                AllowAutoRedirect = false
            });

        await LoginAsync(ownerClient, "analytics-owner@example.test");
        await LoginAsync(otherClient, "analytics-other@example.test");

        var url =
            $"/api/sites/{sites.OwnerSiteId}/analytics/summary";

        const string range = "?from=2026-01-10&to=2026-01-11";

        // Accurate analytics, including an existing
        // session that started before the selected range.
        var summary = await ownerClient
            .GetFromJsonAsync<AnalyticsSummaryResponse>(
                url + range);

        Assert.NotNull(summary);

        Assert.Equal(2L, summary.Pageviews);
        Assert.Equal(2L, summary.Sessions);
        Assert.Equal(2L, summary.CustomEvents);
        Assert.Equal(4L, summary.TotalEvents);

        // The exclusive ending boundary belongs
        // to the following date range.
        var nextDay = await ownerClient
            .GetFromJsonAsync<AnalyticsSummaryResponse>(
                url + "?from=2026-01-11&to=2026-01-12");

        Assert.NotNull(nextDay);
        Assert.Equal(1L, nextDay.Pageviews);
        Assert.Equal(1L, nextDay.Sessions);
        Assert.Equal(1L, nextDay.TotalEvents);

        // A registered website with no events.
        var empty = await ownerClient
            .GetFromJsonAsync<AnalyticsSummaryResponse>(
                $"/api/sites/{sites.EmptySiteId}/analytics/summary"
                + range);

        Assert.Equal(
            new AnalyticsSummaryResponse(0, 0, 0, 0),
            empty);

        // Anonymous access.
        using var unauthorized =
            await anonymousClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // Another user cannot access the owner's analytics.
        using var forbidden =
            await otherClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            forbidden.StatusCode);

        // The owner cannot access another user's analytics.
        using var otherSite = await ownerClient.GetAsync(
            $"/api/sites/{sites.OtherSiteId}/analytics/summary"
            + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            otherSite.StatusCode);

        // Nonexistent website.
        using var missing = await ownerClient.GetAsync(
            $"/api/sites/{Guid.NewGuid()}/analytics/summary"
            + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            missing.StatusCode);

        // Invalid date ranges.
        foreach (var invalidRange in new[]
        {
            "",
            "?from=2026-01-10",
            "?from=2026-01-10&to=2026-01-10",
            "?from=2026-01-11&to=2026-01-10",
            "?from=2026-01-01&to=2026-12-31",
            "?from=invalid&to=2026-01-11"
        })
        {
            using var response =
                await ownerClient.GetAsync(url + invalidRange);

            Assert.Equal(
                HttpStatusCode.BadRequest,
                response.StatusCode);
        }
    }

    private static async Task LoginAsync(
        HttpClient client,
        string email)
    {
        var csrf = await client
            .GetFromJsonAsync<JsonElement>("/api/auth/csrf");

        var token = csrf.GetProperty("token").GetString();

        Assert.False(string.IsNullOrWhiteSpace(token));

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            "/api/auth/login");

        request.Headers.Add("X-CSRF-TOKEN", token);

        request.Content = JsonContent.Create(new
        {
            Email = email,
            Password
        });

        using var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private static async Task<(
        Guid OwnerSiteId,
        Guid OtherSiteId,
        Guid EmptySiteId)> SeedAsync(
            IServiceProvider services)
    {
        using var scope = services.CreateScope();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();

        async Task<Guid> CreateUserAsync(string email)
        {
            var user = new ApplicationUser
            {
                Id = Guid.CreateVersion7(),
                UserName = email,
                Email = email,
                EmailConfirmed = true
            };

            var result = await userManager.CreateAsync(
                user,
                Password);

            Assert.True(
                result.Succeeded,
                string.Join(
                    ", ",
                    result.Errors.Select(e => e.Description)));

            return user.Id;
        }

        var ownerId = await CreateUserAsync(
            "analytics-owner@example.test");

        var otherOwnerId = await CreateUserAsync(
            "analytics-other@example.test");

        var ownerSiteId = Guid.CreateVersion7();
        var otherSiteId = Guid.CreateVersion7();
        var emptySiteId = Guid.CreateVersion7();

        db.Sites.Add(new()
        {
            Id = ownerSiteId,
            OwnerId = ownerId,
            Name = "Owner Website",
            Domain = "owner.example.test",
            PublicTrackingId = Guid.NewGuid(),
            IsActive = false
        });

        db.Sites.Add(new()
        {
            Id = otherSiteId,
            OwnerId = otherOwnerId,
            Name = "Other Website",
            Domain = "other.example.test",
            PublicTrackingId = Guid.NewGuid(),
            IsActive = true
        });

        db.Sites.Add(new()
        {
            Id = emptySiteId,
            OwnerId = ownerId,
            Name = "Empty Website",
            Domain = "empty.example.test",
            PublicTrackingId = Guid.NewGuid(),
            IsActive = true
        });

        var start = new DateTimeOffset(
            2026, 1, 10, 0, 0, 0, TimeSpan.Zero);

        var end = start.AddDays(1);

        Guid AddSession(
            Guid siteId,
            DateTimeOffset startedAt,
            DateTimeOffset lastSeenAt)
        {
            var sessionId = Guid.CreateVersion7();

            db.Sessions.Add(new()
            {
                Id = sessionId,
                SiteId = siteId,
                ClientSessionId = Guid.NewGuid(),
                StartedAt = startedAt,
                LastSeenAt = lastSeenAt
            });

            return sessionId;
        }

        void AddEvent(
            Guid siteId,
            Guid sessionId,
            string eventType,
            string path,
            DateTimeOffset occurredAt,
            string? eventName = null)
        {
            db.Events.Add(new()
            {
                Id = Guid.CreateVersion7(),
                ClientEventId = Guid.NewGuid(),
                SiteId = siteId,
                SessionId = sessionId,
                EventType = eventType,
                Path = path,
                EventName = eventName,
                Referrer = null,
                Properties = "{}",
                OccurredAt = occurredAt,
                ReceivedAt = occurredAt
            });
        }

        var sessionA = AddSession(
            ownerSiteId,
            start.AddSeconds(-1),
            start.AddHours(2));

        // Before the selected date range.
        AddEvent(
            ownerSiteId, sessionA, "pageview",
            "/", start.AddSeconds(-1));

        // Exactly at the inclusive starting boundary.
        AddEvent(
            ownerSiteId, sessionA, "pageview",
            "/", start);

        AddEvent(
            ownerSiteId, sessionA, "pageview",
            "/projects", start.AddHours(1));

        AddEvent(
            ownerSiteId, sessionA, "custom",
            "/projects", start.AddHours(2),
            "contact_clicked");

        // Session containing only a custom event.
        var sessionB = AddSession(
            ownerSiteId,
            start.AddHours(3),
            start.AddHours(3));

        AddEvent(
            ownerSiteId, sessionB, "custom",
            "/", start.AddHours(3),
            "resume_downloaded");

        // Exactly at the exclusive ending boundary.
        var sessionC = AddSession(ownerSiteId, end, end);

        AddEvent(
            ownerSiteId, sessionC, "pageview",
            "/about", end);

        // Another customer's analytics.
        var otherSession = AddSession(
            otherSiteId, start, start);

        AddEvent(
            otherSiteId, otherSession, "pageview",
            "/", start);

        await db.SaveChangesAsync();

        return (ownerSiteId, otherSiteId, emptySiteId);
    }



    [Fact]
    public async Task Trends_ShouldGroupByDate_FillMissingDays_AndEnforceOwnership()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var sites = await SeedAsync(factory.Services);

        using var ownerClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var otherClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var anonymousClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = false,
                AllowAutoRedirect = false
            });

        await LoginAsync(
            ownerClient,
            "analytics-owner@example.test");

        await LoginAsync(
            otherClient,
            "analytics-other@example.test");

        var url =
            $"/api/sites/{sites.OwnerSiteId}/analytics/trends";

        const string range =
            "?from=2026-01-09&to=2026-01-13";

        // Verify daily aggregation.
        var trends = await ownerClient
            .GetFromJsonAsync<List<DailyTrafficResponse>>(
                url + range);

        Assert.NotNull(trends);

        var expected = new[]
        {
        new DailyTrafficResponse(
            new DateOnly(2026, 1, 9),
            1, 1, 0, 1),

        new DailyTrafficResponse(
            new DateOnly(2026, 1, 10),
            2, 2, 2, 4),

        new DailyTrafficResponse(
            new DateOnly(2026, 1, 11),
            1, 1, 0, 1),

        new DailyTrafficResponse(
            new DateOnly(2026, 1, 12),
            0, 0, 0, 0)
    };

        Assert.Equal(expected, trends.ToArray());

        // Verify that the ending date is excluded.
        Assert.DoesNotContain(
            trends,
            day => day.Date == new DateOnly(2026, 1, 13));

        // Verify a website without analytics.
        var empty = await ownerClient
            .GetFromJsonAsync<List<DailyTrafficResponse>>(
                $"/api/sites/{sites.EmptySiteId}/analytics/trends"
                + range);

        Assert.NotNull(empty);
        Assert.Equal(4, empty.Count);

        Assert.All(empty, day =>
        {
            Assert.Equal(0L, day.Pageviews);
            Assert.Equal(0L, day.Sessions);
            Assert.Equal(0L, day.CustomEvents);
            Assert.Equal(0L, day.TotalEvents);
        });

        // Verify anonymous access protection.
        using var unauthorized =
            await anonymousClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // Verify tenant isolation.
        using var forbidden =
            await otherClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            forbidden.StatusCode);

        // Verify invalid date range.
        using var invalid = await ownerClient.GetAsync(
            url + "?from=2026-01-01&to=2026-12-31");

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalid.StatusCode);
    }

    [Fact]
    public async Task Pages_ShouldRankPageviews_AndEnforceOwnership()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var sites = await SeedAsync(factory.Services);

        using var ownerClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var otherClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var anonymousClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = false,
                AllowAutoRedirect = false
            });

        await LoginAsync(
            ownerClient,
            "analytics-owner@example.test");

        await LoginAsync(
            otherClient,
            "analytics-other@example.test");

        var url =
            $"/api/sites/{sites.OwnerSiteId}/analytics/pages";

        const string range =
            "?from=2026-01-09&to=2026-01-12";

        // Verify ranking and distinct session counts.
        var pages = await ownerClient
            .GetFromJsonAsync<List<PopularPageResponse>>(
                url + range);

        Assert.NotNull(pages);

        var expected = new[]
        {
        new PopularPageResponse("/", 2, 1),
        new PopularPageResponse("/about", 1, 1),
        new PopularPageResponse("/projects", 1, 1)
    };

        Assert.Equal(expected, pages.ToArray());

        // Verify result limiting.
        var limited = await ownerClient
            .GetFromJsonAsync<List<PopularPageResponse>>(
                url + range + "&limit=2");

        Assert.NotNull(limited);

        Assert.Equal(
            expected.Take(2).ToArray(),
            limited.ToArray());

        // Verify date boundaries.
        var singleDay = await ownerClient
            .GetFromJsonAsync<List<PopularPageResponse>>(
                url + "?from=2026-01-10&to=2026-01-11");

        Assert.NotNull(singleDay);

        Assert.Equal(
            new[]
            {
            new PopularPageResponse("/", 1, 1),
            new PopularPageResponse("/projects", 1, 1)
            },
            singleDay.ToArray());

        // Verify a website without pageviews.
        var empty = await ownerClient
            .GetFromJsonAsync<List<PopularPageResponse>>(
                $"/api/sites/{sites.EmptySiteId}/analytics/pages"
                + range);

        Assert.NotNull(empty);
        Assert.Empty(empty);

        // Verify anonymous access protection.
        using var unauthorized =
            await anonymousClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // Verify tenant isolation.
        using var forbidden =
            await otherClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            forbidden.StatusCode);

        // Verify invalid result limits.
        foreach (var limit in new[] { -1, 0, 101, 1000000 })
        {
            using var response = await ownerClient.GetAsync(
                url + range + $"&limit={limit}");

            Assert.Equal(
                HttpStatusCode.BadRequest,
                response.StatusCode);
        }

        // Verify invalid date range.
        using var invalidRange = await ownerClient.GetAsync(
            url + "?from=2026-01-01&to=2026-12-31");

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalidRange.StatusCode);
    }


    [Fact]
    public async Task Sources_ShouldRankReferrers_AndEnforceOwnership()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var sites = await SeedAsync(factory.Services);

        var ownerSiteId = sites.OwnerSiteId;

        // Prepare predictable referrer data in the isolated test database.
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            await db.Events.ExecuteUpdateAsync(setters =>
                setters.SetProperty(
                    e => e.Referrer,
                    e => e.SiteId != ownerSiteId ||
                        e.EventType == "custom" ||
                        e.Path == "/"
                        ? "google.com"
                        : e.Path == "/projects"
                            ? "linkedin.com"
                            : null));
        }

        using var ownerClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var otherClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var anonymousClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = false,
                AllowAutoRedirect = false
            });

        await LoginAsync(
            ownerClient,
            "analytics-owner@example.test");

        await LoginAsync(
            otherClient,
            "analytics-other@example.test");

        var url =
            $"/api/sites/{ownerSiteId}/analytics/sources";

        const string range =
            "?from=2026-01-09&to=2026-01-12";

        // Verify ranking, filtering and distinct sessions.
        var sources = await ownerClient
            .GetFromJsonAsync<List<TrafficSourceResponse>>(
                url + range);

        Assert.NotNull(sources);

        var expected = new[]
        {
            new TrafficSourceResponse("google.com", 2, 1),
            new TrafficSourceResponse("linkedin.com", 1, 1)
        };

        Assert.Equal(expected, sources.ToArray());

        // Verify result limiting.
        var limited = await ownerClient
            .GetFromJsonAsync<List<TrafficSourceResponse>>(
                url + range + "&limit=1");

        Assert.NotNull(limited);

        Assert.Equal(
            expected.Take(1).ToArray(),
            limited.ToArray());

        // Verify date filtering and secondary ordering.
        var singleDay = await ownerClient
            .GetFromJsonAsync<List<TrafficSourceResponse>>(
                url + "?from=2026-01-10&to=2026-01-11");

        Assert.NotNull(singleDay);

        Assert.Equal(
            new[]
            {
                new TrafficSourceResponse("google.com", 1, 1),
                new TrafficSourceResponse("linkedin.com", 1, 1)
            },
            singleDay.ToArray());

        // January 11 contains a pageview without a referrer.
        var withoutReferrer = await ownerClient
            .GetFromJsonAsync<List<TrafficSourceResponse>>(
                url + "?from=2026-01-11&to=2026-01-12");

        Assert.NotNull(withoutReferrer);
        Assert.Empty(withoutReferrer);

        // Verify a website without analytics.
        var empty = await ownerClient
            .GetFromJsonAsync<List<TrafficSourceResponse>>(
                $"/api/sites/{sites.EmptySiteId}/analytics/sources"
                + range);

        Assert.NotNull(empty);
        Assert.Empty(empty);

        // Verify anonymous access protection.
        using var unauthorized =
            await anonymousClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // Verify tenant isolation.
        using var forbidden =
            await otherClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            forbidden.StatusCode);

        // Verify invalid limits.
        foreach (var limit in new[] { -1, 0, 101, 1000000 })
        {
            using var response = await ownerClient.GetAsync(
                url + range + $"&limit={limit}");

            Assert.Equal(
                HttpStatusCode.BadRequest,
                response.StatusCode);
        }

        // Verify invalid date range.
        using var invalidRange = await ownerClient.GetAsync(
            url + "?from=2026-01-01&to=2026-12-31");

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalidRange.StatusCode);
    }

    [Fact]
    public async Task CustomEvents_ShouldRankOccurrences_AndEnforceOwnership()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var sites = await SeedAsync(factory.Services);

        var ownerSiteId = sites.OwnerSiteId;

        // Prepare predictable custom events.
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            await db.Events
                .Where(e =>
                    e.SiteId != ownerSiteId ||
                    e.EventType == "custom" ||
                    (e.SiteId == ownerSiteId &&
                    e.EventType == "pageview" &&
                    e.Path == "/projects"))
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(e => e.EventType, "custom")
                    .SetProperty(e => e.EventName, "contact_click"));

            await db.Events
                .Where(e =>
                    e.SiteId == ownerSiteId &&
                    e.EventType == "pageview" &&
                    e.Path == "/about")
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(e => e.EventType, "custom")
                    .SetProperty(e => e.EventName, "resume_download"));
        }

        using var ownerClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var otherClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var anonymousClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = false,
                AllowAutoRedirect = false
            });

        await LoginAsync(
            ownerClient,
            "analytics-owner@example.test");

        await LoginAsync(
            otherClient,
            "analytics-other@example.test");

        var url =
            $"/api/sites/{ownerSiteId}/analytics/custom-events";

        const string range =
            "?from=2026-01-09&to=2026-01-12";

        // Verify ranking and distinct session counts.
        var events = await ownerClient
            .GetFromJsonAsync<List<CustomEventResponse>>(
                url + range);

        Assert.NotNull(events);

        var expected = new[]
        {
            new CustomEventResponse("contact_click", 3, 2),
            new CustomEventResponse("resume_download", 1, 1)
        };

        Assert.Equal(expected, events.ToArray());

        // Verify result limiting.
        var limited = await ownerClient
            .GetFromJsonAsync<List<CustomEventResponse>>(
                url + range + "&limit=1");

        Assert.NotNull(limited);

        Assert.Equal(
            expected.Take(1).ToArray(),
            limited.ToArray());

        // Verify date filtering.
        var singleDay = await ownerClient
            .GetFromJsonAsync<List<CustomEventResponse>>(
                url + "?from=2026-01-10&to=2026-01-11");

        Assert.NotNull(singleDay);

        Assert.Equal(
            new[]
            {
                new CustomEventResponse("contact_click", 3, 2)
            },
            singleDay.ToArray());

        // Verify pageviews are excluded.
        var pageviewsOnly = await ownerClient
            .GetFromJsonAsync<List<CustomEventResponse>>(
                url + "?from=2026-01-09&to=2026-01-10");

        Assert.NotNull(pageviewsOnly);
        Assert.Empty(pageviewsOnly);

        // Verify an empty website.
        var empty = await ownerClient
            .GetFromJsonAsync<List<CustomEventResponse>>(
                $"/api/sites/{sites.EmptySiteId}/analytics/custom-events"
                + range);

        Assert.NotNull(empty);
        Assert.Empty(empty);

        // Verify authentication.
        using var unauthorized =
            await anonymousClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // Verify tenant isolation.
        using var forbidden =
            await otherClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            forbidden.StatusCode);

        // Verify invalid limits.
        foreach (var limit in new[] { -1, 0, 101, 1000000 })
        {
            using var response = await ownerClient.GetAsync(
                url + range + $"&limit={limit}");

            Assert.Equal(
                HttpStatusCode.BadRequest,
                response.StatusCode);
        }

        // Verify invalid date range.
        using var invalidRange = await ownerClient.GetAsync(
            url + "?from=2026-01-01&to=2026-12-31");

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalidRange.StatusCode);
    }


    [Fact]
    public async Task Engagement_ShouldCalculateMetrics_AndEnforceOwnership()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var sites = await SeedAsync(factory.Services);

        using var ownerClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var otherClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = true,
                AllowAutoRedirect = false
            });

        using var anonymousClient = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                HandleCookies = false,
                AllowAutoRedirect = false
            });

        await LoginAsync(
            ownerClient,
            "analytics-owner@example.test");

        await LoginAsync(
            otherClient,
            "analytics-other@example.test");

        var url =
            $"/api/sites/{sites.OwnerSiteId}/analytics/engagement";

        const string range =
            "?from=2026-01-09&to=2026-01-12";

        // Verify overall engagement metrics.
        var engagement = await ownerClient
            .GetFromJsonAsync<EngagementResponse>(
                url + range);

        Assert.NotNull(engagement);

        Assert.Equal(
            new EngagementResponse(
                Sessions: 3,
                EngagedSessions: 2,
                AverageObservedDurationSeconds: 2400.33,
                EngagementRate: 66.67
            ),
            engagement);

        // Verify that session counts match the summary.
        var summary = await ownerClient
            .GetFromJsonAsync<AnalyticsSummaryResponse>(
                $"/api/sites/{sites.OwnerSiteId}/analytics/summary"
                + range);

        Assert.NotNull(summary);
        Assert.Equal(summary.Sessions, engagement.Sessions);

        // Verify session activity within a selected day.
        var singleDay = await ownerClient
            .GetFromJsonAsync<EngagementResponse>(
                url + "?from=2026-01-10&to=2026-01-11");

        Assert.NotNull(singleDay);

        Assert.Equal(
            new EngagementResponse(
                Sessions: 2,
                EngagedSessions: 2,
                AverageObservedDurationSeconds: 3600,
                EngagementRate: 100
            ),
            singleDay);

        // Verify a single-pageview session.
        var singlePageview = await ownerClient
            .GetFromJsonAsync<EngagementResponse>(
                url + "?from=2026-01-11&to=2026-01-12");

        Assert.NotNull(singlePageview);

        Assert.Equal(
            new EngagementResponse(
                Sessions: 1,
                EngagedSessions: 0,
                AverageObservedDurationSeconds: 0,
                EngagementRate: 0
            ),
            singlePageview);

        // Verify an empty website.
        var empty = await ownerClient
            .GetFromJsonAsync<EngagementResponse>(
                $"/api/sites/{sites.EmptySiteId}/analytics/engagement"
                + range);

        Assert.NotNull(empty);

        Assert.Equal(
            new EngagementResponse(0, 0, 0, 0),
            empty);

        // Verify a period without activity.
        var emptyPeriod = await ownerClient
            .GetFromJsonAsync<EngagementResponse>(
                url + "?from=2026-01-12&to=2026-01-13");

        Assert.NotNull(emptyPeriod);

        Assert.Equal(
            new EngagementResponse(0, 0, 0, 0),
            emptyPeriod);

        // Verify authentication.
        using var unauthorized =
            await anonymousClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // Verify tenant isolation.
        using var forbidden =
            await otherClient.GetAsync(url + range);

        Assert.Equal(
            HttpStatusCode.NotFound,
            forbidden.StatusCode);

        // Verify invalid date ranges.
        foreach (var invalidRange in new[]
        {
            "?from=2026-01-01&to=2026-12-31",
            "?from=2026-01-10&to=2026-01-10",
            "?from=2026-01-11&to=2026-01-10",
            "?from=2026-01-10"
        })
        {
            using var response =
                await ownerClient.GetAsync(url + invalidRange);

            Assert.Equal(
                HttpStatusCode.BadRequest,
                response.StatusCode);
        }
    }
}
