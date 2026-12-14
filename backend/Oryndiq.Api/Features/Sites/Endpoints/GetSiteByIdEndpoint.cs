using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Sites.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Sites.Endpoints;

public static class GetSiteByIdEndpoint
{
    public static async Task<IResult> HandleAsync(
        Guid id,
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

        var site = await db.Sites
            .AsNoTracking()
            .Where(site =>
                site.Id == id &&
                site.OwnerId == ownerId)
            .Select(site => new SiteResponse(
                site.Id,
                site.Name,
                site.Domain,
                site.PublicTrackingId,
                site.IsActive,
                site.CreatedAt))
            .SingleOrDefaultAsync(cancellationToken);

        if (site is null)
        {
            return Results.NotFound(new
            {
                Message = "Website not found."
            });
        }

        return Results.Ok(site);
    }
}
