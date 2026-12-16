namespace Oryndiq.Api.Features.Analytics.Dtos;

public sealed record AnalyticsSummaryResponse(
    long Pageviews,
    long Sessions,
    long CustomEvents,
    long TotalEvents
);
