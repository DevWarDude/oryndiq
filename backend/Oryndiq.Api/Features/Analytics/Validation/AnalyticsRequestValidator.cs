using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Analytics.Validation;

public static class AnalyticsRequestValidator
{
    private const int MaxRangeDays = 90;
    private const int MaxResultLimit = 100;

    public static async Task<(
        DateTimeOffset FromUtc,
        DateTimeOffset ToUtc,
        IResult? Error)> ValidateAsync(
            Guid siteId,
            DateOnly? from,
            DateOnly? to,
            ClaimsPrincipal user,
            OryndiqDbContext db,
            CancellationToken cancellationToken,
            int? resultLimit = null)
    {
        var userId = user.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(userId, out var ownerId))
        {
            return (
                default,
                default,
                Results.Unauthorized()
            );
        }

        if (from is null || to is null)
        {
            return (
                default,
                default,
                Results.BadRequest(new
                {
                    Message = "Both from and to dates are required."
                })
            );
        }

        var days = to.Value.DayNumber -
                   from.Value.DayNumber;

        if (days <= 0 || days > MaxRangeDays)
        {
            return (
                default,
                default,
                Results.BadRequest(new
                {
                    Message = "Date range must be between 1 and 90 days."
                })
            );
        }

        if (resultLimit is < 1 or > MaxResultLimit)
        {
            return (
                default,
                default,
                Results.BadRequest(new
                {
                    Message = "Limit must be between 1 and 100."
                })
            );
        }

        var siteExists = await db.Sites
            .AsNoTracking()
            .AnyAsync(
                site =>
                    site.Id == siteId &&
                    site.OwnerId == ownerId,
                cancellationToken);

        if (!siteExists)
        {
            return (
                default,
                default,
                Results.NotFound(new
                {
                    Message = "Website not found."
                })
            );
        }

        var fromUtc = new DateTimeOffset(
            from.Value.ToDateTime(
                TimeOnly.MinValue,
                DateTimeKind.Utc));

        var toUtc = new DateTimeOffset(
            to.Value.ToDateTime(
                TimeOnly.MinValue,
                DateTimeKind.Utc));

        return (fromUtc, toUtc, null);
    }
}
