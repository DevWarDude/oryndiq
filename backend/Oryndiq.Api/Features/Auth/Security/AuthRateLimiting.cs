using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Oryndiq.Api.Features.Auth.Security;

public static class AuthRateLimiting
{
    public const string Login = "auth-login";
    public const string Email = "auth-email";
    public const string Token = "auth-token";
    public const string Csrf = "auth-csrf";

    public static IServiceCollection AddAuthRateLimiting(
        this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode =
                StatusCodes.Status429TooManyRequests;

            options.AddPolicy(Login, context =>
                CreatePartition(context, 10));

            options.AddPolicy(Email, context =>
                CreatePartition(context, 5));

            options.AddPolicy(Token, context =>
                CreatePartition(context, 10));

            options.AddPolicy(Csrf, context =>
                CreatePartition(context, 30));

            options.OnRejected = async (context, cancellationToken) =>
            {
                var response = context.HttpContext.Response;

                response.Headers.CacheControl = "no-store";

                if (context.Lease.TryGetMetadata(
                    MetadataName.RetryAfter,
                    out var retryAfter))
                {
                    response.Headers.RetryAfter =
                        Math.Ceiling(retryAfter.TotalSeconds)
                            .ToString(CultureInfo.InvariantCulture);
                }

                await response.WriteAsJsonAsync(new
                {
                    Message = "Too many requests. Please try again later."
                }, cancellationToken);
            };
        });

        return services;
    }

    private static RateLimitPartition<string> CreatePartition(
        HttpContext context,
        int permitLimit)
    {
        var ipAddress = context.Connection
            .RemoteIpAddress?.ToString() ?? "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ipAddress,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimit,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            });
    }
}
