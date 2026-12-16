namespace Oryndiq.Api.Features.Analytics.Dtos;

public sealed record CustomEventResponse(
    string EventName,
    long Occurrences,
    long Sessions
);
