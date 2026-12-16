using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Analytics.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Queries;

public static class DailyTrafficQuery
{
    public static async Task<List<DailyTrafficResponse>> ExecuteAsync(
        OryndiqDbContext db,
        Guid siteId,
        DateTimeOffset from,
        DateTimeOffset to,
        CancellationToken cancellationToken)
    {
        var results = await db.Events
            .AsNoTracking()
            .Where(e =>
                e.SiteId == siteId &&
                e.OccurredAt >= from &&
                e.OccurredAt < to)
            .GroupBy(e => e.OccurredAt.DateTime.Date)
            .Select(group => new
            {
                Date = group.Key,

                Pageviews = group.LongCount(
                    e => e.EventType == "pageview"),

                Sessions = group
                    .Select(e => e.SessionId)
                    .Distinct()
                    .LongCount(),

                CustomEvents = group.LongCount(
                    e => e.EventType == "custom"),

                TotalEvents = group.LongCount()
            })
            .ToListAsync(cancellationToken);

        var dailyResults = results.ToDictionary(
            result => DateOnly.FromDateTime(result.Date),
            result => new DailyTrafficResponse(
                DateOnly.FromDateTime(result.Date),
                result.Pageviews,
                result.Sessions,
                result.CustomEvents,
                result.TotalEvents
            ));

        var response = new List<DailyTrafficResponse>();

        var startDate = DateOnly.FromDateTime(from.UtcDateTime);
        var endDate = DateOnly.FromDateTime(to.UtcDateTime);

        for (
            var date = startDate;
            date < endDate;
            date = date.AddDays(1))
        {
            if (dailyResults.TryGetValue(date, out var traffic))
            {
                response.Add(traffic);
            }
            else
            {
                response.Add(new DailyTrafficResponse(
                    Date: date,
                    Pageviews: 0,
                    Sessions: 0,
                    CustomEvents: 0,
                    TotalEvents: 0
                ));
            }
        }

        return response;
    }
}
