using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Queries;

public static class EngagementQuery
{
    public static async Task<EngagementResponse> ExecuteAsync(
        OryndiqDbContext db,
        Guid siteId,
        DateTimeOffset from,
        DateTimeOffset to,
        CancellationToken cancellationToken)
    {
        var sessionActivity = db.Events
            .AsNoTracking()
            .Where(e =>
                e.SiteId == siteId &&
                e.OccurredAt >= from &&
                e.OccurredAt < to)
            .GroupBy(e => e.SessionId)
            .Select(group => new
            {
                SessionId = group.Key,

                EventCount = group.LongCount(),

                CustomEvents = group.LongCount(
                    e => e.EventType == "custom"),

                FirstEventAt = group.Min(
                    e => e.OccurredAt),

                LastEventAt = group.Max(
                    e => e.OccurredAt)
            });

        var result = await sessionActivity
            .GroupBy(_ => 1)
            .Select(group => new
            {
                Sessions = group.LongCount(),

                EngagedSessions = group.LongCount(
                    session =>
                        session.EventCount >= 2 ||
                        session.CustomEvents > 0),

                AverageObservedDurationSeconds =
                    group.Average(session =>
                        (session.LastEventAt -
                         session.FirstEventAt).TotalSeconds)
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (result is null || result.Sessions == 0)
        {
            return new EngagementResponse(
                Sessions: 0,
                EngagedSessions: 0,
                AverageObservedDurationSeconds: 0,
                EngagementRate: 0
            );
        }

        var engagementRate =
            (double)result.EngagedSessions /
            result.Sessions * 100;

        return new EngagementResponse(
            Sessions: result.Sessions,
            EngagedSessions: result.EngagedSessions,
            AverageObservedDurationSeconds: Math.Round(
                result.AverageObservedDurationSeconds, 2),
            EngagementRate: Math.Round(
                engagementRate, 2)
        );
    }
}
