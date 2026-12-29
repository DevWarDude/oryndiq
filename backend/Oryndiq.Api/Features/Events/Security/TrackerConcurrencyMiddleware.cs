using Microsoft.AspNetCore.RateLimiting;

namespace Oryndiq.Api.Features.Events.Security;

public sealed class TrackerConcurrencyMiddleware(
    RequestDelegate next)
{
    public async Task InvokeAsync(
        HttpContext context,
        TrackerIngestionLimits limits)
    {
        var policy = context.GetEndpoint()?
            .Metadata
            .GetMetadata<EnableRateLimitingAttribute>()?
            .PolicyName;

        if (policy != EventIngestionRateLimitPolicy.Name)
        {
            await next(context);
            return;
        }

        using var lease = limits.TryEnter();

        if (!lease.IsAcquired)
        {
            context.Response.StatusCode =
                StatusCodes.Status429TooManyRequests;

            context.Response.Headers.RetryAfter = "1";
            context.Response.Headers.CacheControl = "no-store";

            await context.Response.WriteAsJsonAsync(new
            {
                Message = "Analytics ingestion is temporarily busy."
            });

            return;
        }

        await next(context);
    }
}
