using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Oryndiq.Api.Features.Events.Security;

public sealed class EventIngestionRateLimitPolicy
    : IRateLimiterPolicy<string>
{
    public const string Name = "event-ingestion";

    public RateLimitPartition<string> GetPartition(
        HttpContext httpContext)
    {
        var ipAddress = TrackerIngestionLimits.ClientPartition(
            httpContext.Connection.RemoteIpAddress);

        return RateLimitPartition.GetFixedWindowLimiter(
            ipAddress,
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 120,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                QueueProcessingOrder =
                    QueueProcessingOrder.OldestFirst,
                AutoReplenishment = true
            });
    }

    public Func<OnRejectedContext, CancellationToken, ValueTask>
        OnRejected => async (context, cancellationToken) =>
        {
            var response = context.HttpContext.Response;

            response.StatusCode =
                StatusCodes.Status429TooManyRequests;

            response.Headers.CacheControl = "no-store";

            if (context.Lease.TryGetMetadata(
                MetadataName.RetryAfter,
                out var retryAfter))
            {
                response.Headers.RetryAfter =
                    Math.Ceiling(retryAfter.TotalSeconds)
                        .ToString(CultureInfo.InvariantCulture);
            }

            await response.WriteAsJsonAsync(
                new
                {
                    Message = "Too many analytics requests. Try again later."
                },
                cancellationToken);
        };
}
