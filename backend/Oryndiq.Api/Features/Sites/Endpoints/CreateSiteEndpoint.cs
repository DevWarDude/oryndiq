using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Oryndiq.Api.Features.Sites.Dtos;
using Oryndiq.Api.Features.Sites.Entities;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Sites.Endpoints;

public static class CreateSiteEndpoint
{
    public static async Task<IResult> HandleAsync(
        CreateSiteRequest request,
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

        // 2. Normalize the request
        var name = request.Name?.Trim();

        var domain = request.Domain?
            .Trim()
            .ToLowerInvariant();

        // 3. Validate the request
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(name)
            || name.Length > 100)
        {
            errors["name"] =
                ["Website name must be between 1 and 100 characters."];
        }

        if (string.IsNullOrWhiteSpace(domain)
            || !IsValidDomain(domain))
        {
            errors["domain"] =
                ["Enter a valid domain, such as example.com."];
        }

        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors);
        }

        // 4. Create the website
        var now = DateTimeOffset.UtcNow;

        var site = new Site
        {
            OwnerId = ownerId,
            Name = name!,
            Domain = domain!,
            CreatedAt = now.AddTicks(
                -(now.Ticks % TimeSpan.TicksPerMicrosecond))
        };

        db.Sites.Add(site);

        // 5. Save to PostgreSQL
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "IX_Sites_OwnerId_Domain"
            })
        {
            return Results.Conflict(new
            {
                Message = "You have already registered this website."
            });
        }

        // 6. Construct the response
        var response = new SiteResponse(
            site.Id,
            site.Name,
            site.Domain,
            site.PublicTrackingId,
            site.IsActive,
            site.CreatedAt);

        return Results.Created(
            $"/api/sites/{site.Id}",
            response);
    }

    private static bool IsValidDomain(string domain)
    {
        if (domain.Length > 253)
        {
            return false;
        }

        var labels = domain.Split('.');

        if (labels.Length < 2)
        {
            return false;
        }

        return labels.All(label =>
            label.Length is >= 1 and <= 63
            && !label.StartsWith('-')
            && !label.EndsWith('-')
            && label.All(character =>
                char.IsAsciiLetterOrDigit(character)
                || character == '-'))
            && labels[^1].Any(char.IsAsciiLetter);
    }
}
