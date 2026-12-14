using System.Text.Json.Serialization;

namespace Oryndiq.Api.Features.Events.Dtos;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record IngestEventRequest(
    Guid? PublicTrackingId,
    Guid? ClientEventId,
    Guid? ClientSessionId,
    string? EventType,
    string? Path,
    string? EventName,
    string? Referrer,
    DateTimeOffset? OccurredAt
);
