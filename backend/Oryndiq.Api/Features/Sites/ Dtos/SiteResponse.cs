namespace Oryndiq.Api.Features.Sites.Dtos;

public sealed record SiteResponse(
    Guid Id,
    string Name,
    string Domain,
    Guid PublicTrackingId,
    bool IsActive,
    DateTimeOffset CreatedAt
);
