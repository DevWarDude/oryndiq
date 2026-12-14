using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Sites.Dtos;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Sites.Endpoints;

public static class UpdateSiteEndpoint
{
    public static async Task<IResult> HandleAsync(
        Guid id,
        UpdateSiteRequest request,
        ClaimsPrincipal user,
        OryndiqDbContext db,
        CancellationToken cancellationToken)
    {
        // 1. Identify the authenticated user
        var userId = user.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userId, out var ownerId))
        {
            return Results.Unauthorized();
        }

        // 2. Validate the request
        var errors = new Dictionary<string, string[]>();

        if (request.Name is null && request.IsActive is null)
        {
            errors["request"] =
                ["Provide at least one field to update."];
        }

        var name = request.Name?.Trim();

        if (name is not null &&
            (name.Length == 0 || name.Length > 100))
        {
            errors["name"] =
                ["Website name must be between 1 and 100 characters."];
        }

        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors);
        }

        // 3. Retrieve the website with ownership verification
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

        // 4. Apply only the requested changes
        if (name is not null)
        {
            site.Name = name;
        }

        if (request.IsActive.HasValue)
        {
            site.IsActive = request.IsActive.Value;
        }

        // 5. Save changes
        await db.SaveChangesAsync(cancellationToken);

        // 6. Return the updated website
        var response = new SiteResponse(
            site.Id,
            site.Name,
            site.Domain,
            site.PublicTrackingId,
            site.IsActive,
            site.CreatedAt);

        return Results.Ok(response);
    }
}
