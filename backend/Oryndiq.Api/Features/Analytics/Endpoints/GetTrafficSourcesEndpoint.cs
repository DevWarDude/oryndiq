using System.Security.Claims;
using Oryndiq.Api.Features.Analytics.Queries;
using Oryndiq.Api.Features.Analytics.Validation;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Endpoints;

public static class GetTrafficSourcesEndpoint
{
    public static async Task<IResult> HandleAsync(
        Guid siteId,
        DateOnly? from,
        DateOnly? to,
        int? limit,
        ClaimsPrincipal user,
        OryndiqDbContext db,
        CancellationToken cancellationToken)
    {
        var sourceLimit = limit ?? 10;

        var (fromUtc, toUtc, error) =
            await AnalyticsRequestValidator.ValidateAsync(
                siteId,
                from,
                to,
                user,
                db,
                cancellationToken,
                resultLimit: sourceLimit);

        if (error is not null)
        {
            return error;
        }

        var sources = await TrafficSourcesQuery.ExecuteAsync(
            db,
            siteId,
            fromUtc,
            toUtc,
            sourceLimit,
            cancellationToken);

        return Results.Ok(sources);
    }
}
