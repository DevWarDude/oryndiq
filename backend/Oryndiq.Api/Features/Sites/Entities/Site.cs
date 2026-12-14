using Oryndiq.Api.Features.Auth.Entities;

namespace Oryndiq.Api.Features.Sites.Entities;

public sealed class Site
{
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public Guid OwnerId { get; set; }

    public required string Name { get; set; }

    public required string Domain { get; set; }

    public Guid PublicTrackingId { get; set; } = Guid.NewGuid();

    public bool IsActive { get; set; } = true;

    public DateTimeOffset CreatedAt { get; set; }
        = DateTimeOffset.UtcNow;

    public ApplicationUser Owner { get; set; } = null!;
}
