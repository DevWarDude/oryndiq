using Oryndiq.Api.Features.Sessions.Entities;

namespace Oryndiq.Api.Features.Events.Entities;

public sealed class Event
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public required Guid ClientEventId { get; set; }

    public required Guid SiteId { get; set; }

    public required Guid SessionId { get; set; }

    public required string EventType { get; set; }

    public string? EventName { get; set; }

    public required string Path { get; set; }

    public string? Referrer { get; set; }

    public string? Properties { get; set; }

    public required DateTimeOffset OccurredAt { get; set; }

    public DateTimeOffset ReceivedAt { get; set; }
        = DateTimeOffset.UtcNow;

    public Session Session { get; set; } = null!;
}
