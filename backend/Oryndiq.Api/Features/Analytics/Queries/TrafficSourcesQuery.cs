using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;


namespace Oryndiq.Api.Features.Analytics.Queries;

public static class TrafficSourcesQuery
{
    public static async Task<List<TrafficSourceResponse>> ExecuteAsync(
        OryndiqDbContext db,
        Guid siteId,
        DateTimeOffset from,
        DateTimeOffset to,
        int limit,
        CancellationToken cancellationToken)
    {
        return await db.Events
            .AsNoTracking()
            .Where(e =>
                e.SiteId == siteId &&
                e.EventType == "pageview" &&
                e.Referrer != null &&
                e.Referrer != "" &&
                e.OccurredAt >= from &&
                e.OccurredAt < to)
            .GroupBy(e => e.Referrer!)
            .Select(group => new
            {
                Source = group.Key,

                ReferredPageviews = group.LongCount(),

                Sessions = group
                    .Select(e => e.SessionId)
                    .Distinct()
                    .LongCount()
            })
            .OrderByDescending(source => source.ReferredPageviews)
            .ThenBy(source => source.Source)
            .Take(limit)
            .Select(source => new TrafficSourceResponse(
                source.Source,
                source.ReferredPageviews,
                source.Sessions
            ))
            .ToListAsync(cancellationToken);
    }
}
