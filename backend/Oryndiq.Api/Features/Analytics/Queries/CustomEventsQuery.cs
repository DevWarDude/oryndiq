using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Queries;

public static class CustomEventsQuery
{
    public static async Task<List<CustomEventResponse>> ExecuteAsync(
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
                e.EventType == "custom" &&
                e.EventName != null &&
                e.EventName != "" &&
                e.OccurredAt >= from &&
                e.OccurredAt < to)
            .GroupBy(e => e.EventName!)
            .Select(group => new
            {
                EventName = group.Key,

                Occurrences = group.LongCount(),

                Sessions = group
                    .Select(e => e.SessionId)
                    .Distinct()
                    .LongCount()
            })
            .OrderByDescending(e => e.Occurrences)
            .ThenBy(e => e.EventName)
            .Take(limit)
            .Select(e => new CustomEventResponse(
                e.EventName,
                e.Occurrences,
                e.Sessions
            ))
            .ToListAsync(cancellationToken);
    }
}
