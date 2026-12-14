using System.Text.Json.Serialization;

namespace Oryndiq.Api.Features.Sites.Dtos;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateSiteRequest(
    string? Name,
    bool? IsActive
);
