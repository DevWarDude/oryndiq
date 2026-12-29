using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Primitives;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Events.Dtos;
using Oryndiq.Api.Features.Events.Endpoints;
using Oryndiq.Api.Features.Events.Security;
using Oryndiq.Api.Features.Sites.Entities;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class TrackerOriginTests
{
    [Theory]
    [InlineData("https://example.com", "example.com")]
    [InlineData("https://EXAMPLE.COM", "example.com")]
    [InlineData("https://www.example.com", "www.example.com")]
    [InlineData("https://app.example.com", "app.example.com")]
    [InlineData("https://xn--bcher-kva.example", "xn--bcher-kva.example")]
    public void ValidOrigins_ReturnNormalizedHost(
        string origin,
        string expected)
    {
        Assert.True(
            TrackerOriginPolicy.TryGetHttpsHost(
                origin,
                out var hostname));

        Assert.Equal(expected, hostname);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("null")]
    [InlineData("*")]
    [InlineData("http://example.com")]
    [InlineData("https://localhost")]
    [InlineData("https://127.0.0.1")]
    [InlineData("https://[::1]")]
    [InlineData("https://example.com:8443")]
    [InlineData("https://example.com:443")]
    [InlineData("https://example.com/")]
    [InlineData("https://example.com/path")]
    [InlineData("https://example.com?query=1")]
    [InlineData("https://example.com#fragment")]
    [InlineData("https://user@example.com")]
    [InlineData("https://example.com.")]
    [InlineData("https://-example.com")]
    [InlineData("https://example..com")]
    [InlineData("https://example.com, https://other.com")]
    [InlineData(" https://example.com")]
    public void InvalidOrigins_AreRejected(string? origin)
    {
        Assert.False(
            TrackerOriginPolicy.TryGetHttpsHost(
                origin,
                out _));
    }

    [Fact]
    public void Production_RejectsMultipleOriginHeaders()
    {
        var context = new DefaultHttpContext();

        context.Request.Headers["Origin"] = new StringValues(
            new[]
            {
                "https://example.com",
                "https://other.com"
            });

        Assert.False(
            new TrackerOriginPolicy(false)
                .TryResolve(context.Request, out _));
    }

    [Fact]
    public void Development_PreservesExistingBehavior()
    {
        var context = new DefaultHttpContext();

        Assert.True(
            new TrackerOriginPolicy(true)
                .TryResolve(context.Request, out var domain));

        Assert.Null(domain);
    }

    [Fact]
    public async Task Production_OnlyAcceptsRegisteredOrigin()
    {
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        await using var scope =
            environment.Factory.Services.CreateAsyncScope();

        var db = scope.ServiceProvider
            .GetRequiredService<OryndiqDbContext>();

        var users = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();

        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "tracker-origin@example.test",
            Email = "tracker-origin@example.test",
            EmailConfirmed = true
        };

        Assert.True(
            (await users.CreateAsync(user)).Succeeded);

        var site = new Site
        {
            Id = Guid.CreateVersion7(),
            OwnerId = user.Id,
            Name = "Origin test website",
            Domain = "example.com",
            PublicTrackingId = Guid.NewGuid(),
            IsActive = true,
            CreatedAt = DateTimeOffset.UtcNow
        };

        db.Sites.Add(site);

        await db.SaveChangesAsync();

        var policy = new TrackerOriginPolicy(false);

        using var limits = new TrackerIngestionLimits(
            sitePermitLimit: 2,
            concurrentLimit: 1);

        var request = new IngestEventRequest(
            site.PublicTrackingId,
            Guid.NewGuid(),
            Guid.NewGuid(),
            "pageview",
            "/",
            null,
            null,
            DateTimeOffset.UtcNow);

        async Task<int?> Ingest(
            string? origin,
            IngestEventRequest evt)
        {
            var context = new DefaultHttpContext();

            if (origin is not null)
            {
                context.Request.Headers["Origin"] = origin;
            }

            var result = await IngestEventEndpoint.HandleAsync(
                evt,
                db,
                context,
                policy,
                limits,
                CancellationToken.None);

            var status = Assert
                .IsAssignableFrom<IStatusCodeHttpResult>(result)
                .StatusCode;

            if (status == 429)
            {
                Assert.True(int.TryParse(
                    context.Response.Headers.RetryAfter.ToString(),
                    out var seconds));

                Assert.True(seconds > 0);
                Assert.Equal(
                    "no-store",
                    context.Response.Headers.CacheControl.ToString());
            }

            return status;
        }

        Assert.Equal(403, await Ingest(null, request));

        Assert.Equal(
            403,
            await Ingest("http://example.com", request));

        Assert.Equal(
            404,
            await Ingest("https://another.com", request));

        Assert.Equal(
            404,
            await Ingest("https://www.example.com", request));

        Assert.Equal(
            404,
            await Ingest("https://example.com.evil.test", request));

        Assert.Equal(0, await db.Events.CountAsync());
        Assert.Equal(0, await db.Sessions.CountAsync());

        // Correct origin may ingest.
        Assert.Equal(
            204,
            await Ingest("https://example.com", request));

        // Repeating the same event remains idempotent.
        Assert.Equal(
            204,
            await Ingest("https://example.com", request));

        // Origin validation precedes duplicate acceptance.
        Assert.Equal(
            404,
            await Ingest("https://another.com", request));

        Assert.Equal(1, await db.Events.CountAsync());
        Assert.Equal(1, await db.Sessions.CountAsync());

        // The two admitted requests exhausted this website's budget.
        var excessEvent = request with
        {
            ClientEventId = Guid.NewGuid()
        };

        Assert.Equal(
            429,
            await Ingest("https://example.com", excessEvent));

        Assert.Equal(1, await db.Events.CountAsync());
        Assert.Equal(1, await db.Sessions.CountAsync());

        // Paused websites cannot ingest.
        site.IsActive = false;

        await db.SaveChangesAsync();

        var anotherEvent = request with
        {
            ClientEventId = Guid.NewGuid()
        };

        Assert.Equal(
            404,
            await Ingest("https://example.com", anotherEvent));

        Assert.Equal(1, await db.Events.CountAsync());
    }
}
