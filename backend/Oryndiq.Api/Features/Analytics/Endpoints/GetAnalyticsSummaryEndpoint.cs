using System.Security.Claims;
using Oryndiq.Api.Features.Analytics.Queries;
using Oryndiq.Api.Features.Analytics.Validation;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Endpoints;

public static class GetAnalyticsSummaryEndpoint
{
    public static async Task<IResult> HandleAsync(
        Guid siteId,
        DateOnly? from,
        DateOnly? to,
        ClaimsPrincipal user,
        OryndiqDbContext db,
        CancellationToken cancellationToken)
    {
        var (fromUtc, toUtc, error) =
            await AnalyticsRequestValidator.ValidateAsync(
                siteId,
                from,
                to,
                user,
                db,
                cancellationToken);

        if (error is not null)
        {
            return error;
        }

        var summary = await AnalyticsSummaryQuery.ExecuteAsync(
            db,
            siteId,
            fromUtc,
            toUtc,
            cancellationToken);

        return Results.Ok(summary);
    }
}
