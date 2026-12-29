using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Oryndiq.Api.Features.Events.Dtos;
using Oryndiq.Api.Features.Events.Security;
using Oryndiq.Api.Features.Events.Validation;
using Oryndiq.Api.Features.Sessions.Services;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Events.Endpoints;

public static class IngestEventEndpoint
{
    private const int MaxAttempts = 4;

    public static async Task<IResult> HandleAsync(
        IngestEventRequest request,
        OryndiqDbContext db,
        HttpContext context,
        TrackerOriginPolicy originPolicy,
        TrackerIngestionLimits limits,
        CancellationToken cancellationToken)
    {
        if (!originPolicy.TryResolve(
                context.Request,
                out var requiredDomain))
        {
            return Results.StatusCode(
                StatusCodes.Status403Forbidden);
        }

        var now = DateTimeOffset.UtcNow;

        var errors = IngestEventValidator.Validate(request, now);

        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors);
        }

        var occurredAt = NormalizeTimestamp(
            request.OccurredAt.GetValueOrDefault());

        var receivedAt = NormalizeTimestamp(now);

        Guid? chargedSite = null;

        bool TryChargeSite(Guid siteId)
        {
            // Internal transaction retries must not consume
            // additional website permits.
            if (chargedSite == siteId)
            {
                return true;
            }

            var retryAfter = limits.ChargeSite(siteId);

            if (retryAfter is int seconds)
            {
                context.Response.Headers.RetryAfter =
                    seconds.ToString(
                        System.Globalization.CultureInfo.InvariantCulture);

                context.Response.Headers.CacheControl = "no-store";

                return false;
            }

            chargedSite = siteId;

            return true;
        }

        for (var attempt = 1; attempt <= MaxAttempts; attempt++)
        {
            try
            {
                return await IngestAsync(
                    request,
                    db,
                    occurredAt,
                    receivedAt,
                    requiredDomain,
                    TryChargeSite,
                    cancellationToken);
            }
            catch (Exception exception)
                when (IsRetryableConflict(exception))
            {
                // Remove entities tracked during the failed attempt.
                db.ChangeTracker.Clear();

                if (attempt == MaxAttempts)
                {
                    return Results.Problem(
                        title: "Event ingestion is temporarily busy.",
                        statusCode:
                            StatusCodes.Status503ServiceUnavailable);
                }

                // Brief delay before retrying.
                await Task.Delay(
                    Random.Shared.Next(20, 61) * attempt,
                    cancellationToken);
            }
        }

        return Results.Problem(
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }

    private static async Task<IResult> IngestAsync(
        IngestEventRequest request,
        OryndiqDbContext db,
        DateTimeOffset occurredAt,
        DateTimeOffset receivedAt,
        string? requiredDomain,
        Func<Guid, bool> tryChargeSite,
        CancellationToken cancellationToken)
    {
        await using var transaction =
            await db.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        // 1. Resolve the website
        var trackingId =
            request.PublicTrackingId.GetValueOrDefault();

        var siteId = await db.Sites
            .AsNoTracking()
            .Where(site =>
                site.PublicTrackingId == trackingId &&
                site.IsActive &&
                (requiredDomain == null ||
                    site.Domain == requiredDomain))
            .Select(site => (Guid?)site.Id)
            .SingleOrDefaultAsync(cancellationToken);

        if (siteId is null)
        {
            return Results.NotFound(new
            {
                Message = "Website not available."
            });
        }

        // Charge only an active, origin-matched website.
        if (!tryChargeSite(siteId.Value))
        {
            return Results.Json(
                new
                {
                    Message = "Website analytics rate limit exceeded."
                },
                statusCode: StatusCodes.Status429TooManyRequests);
        }

        var clientEventId =
            request.ClientEventId.GetValueOrDefault();

        // 2. Check whether the event already exists
        var alreadyExists = await db.Events
            .AnyAsync(analyticsEvent =>
                analyticsEvent.SiteId == siteId.Value &&
                analyticsEvent.ClientEventId == clientEventId,
                cancellationToken);

        if (alreadyExists)
        {
            await transaction.CommitAsync(cancellationToken);

            return Results.NoContent();
        }

        // 3. Resolve or create the session
        var session = await SessionResolver.ResolveAsync(
            db,
            siteId.Value,
            request.ClientSessionId.GetValueOrDefault(),
            occurredAt,
            cancellationToken);

        // 4. Prepare the event
        db.Events.Add(new()
        {
            Id = Guid.CreateVersion7(),
            ClientEventId = clientEventId,

            SiteId = siteId.Value,
            SessionId = session.Id,

            EventType = request.EventType!,
            Path = request.Path!,
            EventName = request.EventName,
            Referrer = request.Referrer?.ToLowerInvariant(),

            Properties = "{}",

            OccurredAt = occurredAt,
            ReceivedAt = receivedAt
        });

        // 5. Persist both changes
        await db.SaveChangesAsync(cancellationToken);

        // 6. Commit the transaction
        await transaction.CommitAsync(cancellationToken);

        return Results.NoContent();
    }

    private static bool IsRetryableConflict(Exception exception)
    {
        for (Exception? current = exception;
             current is not null;
             current = current.InnerException)
        {
            if (current is not PostgresException postgres)
            {
                continue;
            }

            if (postgres.SqlState is
                PostgresErrorCodes.SerializationFailure or
                PostgresErrorCodes.DeadlockDetected)
            {
                return true;
            }

            return postgres.SqlState ==
                PostgresErrorCodes.UniqueViolation &&
                postgres.ConstraintName is
                    ("IX_Sessions_SiteId_ClientSessionId" or
                     "IX_Events_SiteId_ClientEventId");
        }

        return false;
    }

    private static DateTimeOffset NormalizeTimestamp(
        DateTimeOffset timestamp)
    {
        var utc = timestamp.ToUniversalTime();

        return utc.AddTicks(
            -(utc.Ticks % TimeSpan.TicksPerMicrosecond));
    }
}
