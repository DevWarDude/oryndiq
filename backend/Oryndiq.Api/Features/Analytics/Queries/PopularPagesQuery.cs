using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Queries;

public static class PopularPagesQuery
{
    public static async Task<List<PopularPageResponse>> ExecuteAsync(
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
                e.OccurredAt >= from &&
                e.OccurredAt < to)
            .GroupBy(e => e.Path)
            .Select(group => new
            {
                Path = group.Key,

                Pageviews = group.LongCount(),

                Sessions = group
                    .Select(e => e.SessionId)
                    .Distinct()
                    .LongCount()
            })
            .OrderByDescending(page => page.Pageviews)
            .ThenBy(page => page.Path)
            .Take(limit)
            .Select(page => new PopularPageResponse(
                page.Path,
                page.Pageviews,
                page.Sessions
            ))
            .ToListAsync(cancellationToken);
    }
}
