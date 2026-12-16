namespace Oryndiq.Api.Features.Analytics.Dtos;

public sealed record TrafficSourceResponse(
    string Source,
    long ReferredPageviews,
    long Sessions
);
