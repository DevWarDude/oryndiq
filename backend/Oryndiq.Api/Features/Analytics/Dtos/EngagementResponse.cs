namespace Oryndiq.Api.Features.Analytics.Dtos;

public sealed record EngagementResponse(
    long Sessions,
    long EngagedSessions,
    double AverageObservedDurationSeconds,
    double EngagementRate
);
