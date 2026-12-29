using System.Net;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Features.Events.Security;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class TrackerIngestionLimitsTests
{
    [Fact]
    public void WebsiteBudgets_AreIndependent()
    {
        using var limits = new TrackerIngestionLimits(
            sitePermitLimit: 2,
            concurrentLimit: 1);

        var first = Guid.NewGuid();
        var second = Guid.NewGuid();

        Assert.Null(limits.ChargeSite(first));
        Assert.Null(limits.ChargeSite(first));

        var retryAfter = limits.ChargeSite(first);

        Assert.NotNull(retryAfter);
        Assert.InRange(retryAfter.Value, 1, 60);

        Assert.Null(limits.ChargeSite(second));
    }

    [Fact]
    public void IPv4MappedAddresses_ShareTheSamePartition()
    {
        var ipv4 = IPAddress.Parse("198.51.100.20");

        var mapped = IPAddress.Parse(
            "::ffff:198.51.100.20");

        Assert.Equal(
            TrackerIngestionLimits.ClientPartition(ipv4),
            TrackerIngestionLimits.ClientPartition(mapped));

        Assert.Equal(
            "unknown",
            TrackerIngestionLimits.ClientPartition(null));
    }

    [Fact]
    public void IPv6Addresses_AreGroupedByNetwork()
    {
        var first = IPAddress.Parse("2001:db8:1:2::1");
        var second = IPAddress.Parse("2001:db8:1:2::ffff");
        var different = IPAddress.Parse("2001:db8:1:3::1");

        Assert.Equal(
            TrackerIngestionLimits.ClientPartition(first),
            TrackerIngestionLimits.ClientPartition(second));

        Assert.NotEqual(
            TrackerIngestionLimits.ClientPartition(first),
            TrackerIngestionLimits.ClientPartition(different));
    }

    [Fact]
    public async Task ConcurrencyLimit_ProtectsOnlyTrackerRequests()
    {
        using var services = new ServiceCollection()
            .AddLogging()
            .BuildServiceProvider();

        using var limits = new TrackerIngestionLimits(
            sitePermitLimit: 2,
            concurrentLimit: 1);

        var middleware = new TrackerConcurrencyMiddleware(
            context =>
            {
                context.Response.StatusCode = 204;
                return Task.CompletedTask;
            });

        DefaultHttpContext CreateContext(bool tracker)
        {
            var context = new DefaultHttpContext
            {
                RequestServices = services
            };

            if (tracker)
            {
                context.SetEndpoint(new Endpoint(
                    _ => Task.CompletedTask,
                    new EndpointMetadataCollection(
                        new EnableRateLimitingAttribute(
                            EventIngestionRateLimitPolicy.Name)),
                    "Tracker"));
            }

            return context;
        }

        using (var occupied = limits.TryEnter())
        {
            Assert.True(occupied.IsAcquired);

            var tracker = CreateContext(true);

            using var responseBody = new MemoryStream();

            tracker.Response.Body = responseBody;

            await middleware.InvokeAsync(tracker, limits);

            Assert.Equal(429, tracker.Response.StatusCode);
            Assert.Equal(
                "1",
                tracker.Response.Headers.RetryAfter.ToString());

            var unrelated = CreateContext(false);

            await middleware.InvokeAsync(unrelated, limits);

            Assert.Equal(204, unrelated.Response.StatusCode);
        }

        var available = CreateContext(true);

        await middleware.InvokeAsync(available, limits);

        Assert.Equal(204, available.Response.StatusCode);

        using var released = limits.TryEnter();

        Assert.True(released.IsAcquired);
    }
}
