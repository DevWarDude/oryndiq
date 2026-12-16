using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Queries;

public static class AnalyticsSummaryQuery
{
    public static async Task<AnalyticsSummaryResponse> ExecuteAsync(
        OryndiqDbContext db,
        Guid siteId,
        DateTimeOffset from,
        DateTimeOffset to,
        CancellationToken cancellationToken)
    {
        var summary = await db.Events
            .AsNoTracking()
            .Where(e =>
                e.SiteId == siteId &&
                e.OccurredAt >= from &&
                e.OccurredAt < to)
            .GroupBy(e => e.SiteId)
            .Select(group => new AnalyticsSummaryResponse(
                group.LongCount(e => e.EventType == "pageview"),

                group.Select(e => e.SessionId)
                    .Distinct()
                    .LongCount(),

                group.LongCount(e => e.EventType == "custom"),

                group.LongCount()
            ))
            .SingleOrDefaultAsync(cancellationToken);

        return summary ?? new AnalyticsSummaryResponse(
            Pageviews: 0,
            Sessions: 0,
            CustomEvents: 0,
            TotalEvents: 0
        );
    }
}
