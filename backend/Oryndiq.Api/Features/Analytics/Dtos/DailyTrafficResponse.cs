namespace Oryndiq.Api.Features.Analytics.Dtos;

public sealed record DailyTrafficResponse(
    DateOnly Date,
    long Pageviews,
    long Sessions,
    long CustomEvents,
    long TotalEvents
);
