using System.Security.Claims;
using Oryndiq.Api.Features.Analytics.Queries;
using Oryndiq.Api.Features.Analytics.Validation;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Endpoints;

public static class GetCustomEventsEndpoint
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
        var eventLimit = limit ?? 10;

        var (fromUtc, toUtc, error) =
            await AnalyticsRequestValidator.ValidateAsync(
                siteId,
                from,
                to,
                user,
                db,
                cancellationToken,
                resultLimit: eventLimit);

        if (error is not null)
        {
            return error;
        }

        var events = await CustomEventsQuery.ExecuteAsync(
            db,
            siteId,
            fromUtc,
            toUtc,
            eventLimit,
            cancellationToken);

        return Results.Ok(events);
    }
}
