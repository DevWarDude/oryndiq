using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Sites.Endpoints;

public static class DeactivateSiteEndpoint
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
            .SingleOrDefaultAsync(site =>
                site.Id == id &&
                site.OwnerId == ownerId,
                cancellationToken);

        if (site is null)
        {
            return Results.NotFound(new
            {
                Message = "Website not found."
            });
        }

        if (!site.IsActive)
        {
            return Results.NoContent();
        }

        site.IsActive = false;

        await db.SaveChangesAsync(cancellationToken);

        return Results.NoContent();
    }
}
