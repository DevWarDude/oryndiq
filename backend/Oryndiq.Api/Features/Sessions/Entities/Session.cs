using Oryndiq.Api.Features.Sites.Entities;

namespace Oryndiq.Api.Features.Sessions.Entities;

public sealed class Session
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public required Guid SiteId { get; set; }

    public required Guid ClientSessionId { get; set; }

    public required DateTimeOffset StartedAt { get; set; }

    public required DateTimeOffset LastSeenAt { get; set; }

    public Site Site { get; set; } = null!;
}
