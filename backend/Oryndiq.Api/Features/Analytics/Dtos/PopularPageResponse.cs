namespace Oryndiq.Api.Features.Analytics.Dtos;

public sealed record PopularPageResponse(
    string Path,
    long Pageviews,
    long Sessions
);
