using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Sites.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Sites.Endpoints;

public static class GetSitesEndpoint
{
    public static async Task<IResult> HandleAsync(
        ClaimsPrincipal user,
        OryndiqDbContext db,
        CancellationToken cancellationToken)
    {
        var userId = user.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userId, out var ownerId))
        {
            return Results.Unauthorized();
        }

        var sites = await db.Sites
            .AsNoTracking()
            .Where(site => site.OwnerId == ownerId)
            .OrderByDescending(site => site.CreatedAt)
            .Select(site => new SiteResponse(
                site.Id,
                site.Name,
                site.Domain,
                site.PublicTrackingId,
                site.IsActive,
                site.CreatedAt))
            .ToListAsync(cancellationToken);

        return Results.Ok(sites);
    }
}
