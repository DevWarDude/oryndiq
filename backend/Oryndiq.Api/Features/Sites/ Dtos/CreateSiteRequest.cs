namespace Oryndiq.Api.Features.Sites.Dtos;

public sealed record CreateSiteRequest(
    string? Name,
    string? Domain
);
