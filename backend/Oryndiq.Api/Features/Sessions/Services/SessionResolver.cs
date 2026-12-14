using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Sessions.Entities;
using Oryndiq.Api.Infrastructure.Persistence;

namespace Oryndiq.Api.Features.Sessions.Services;

public static class SessionResolver
{
    public static async Task<Session> ResolveAsync(
        OryndiqDbContext db,
        Guid siteId,
        Guid clientSessionId,
        DateTimeOffset occurredAt,
        CancellationToken cancellationToken)
    {
        var session = await db.Sessions
            .SingleOrDefaultAsync(session =>
                session.SiteId == siteId &&
                session.ClientSessionId == clientSessionId,
                cancellationToken);

        if (session is null)
        {
            session = new Session
            {
                Id = Guid.CreateVersion7(),
                SiteId = siteId,
                ClientSessionId = clientSessionId,
                StartedAt = occurredAt,
                LastSeenAt = occurredAt
            };

            db.Sessions.Add(session);

            return session;
        }

        if (occurredAt < session.StartedAt)
        {
            session.StartedAt = occurredAt;
        }

        if (occurredAt > session.LastSeenAt)
        {
            session.LastSeenAt = occurredAt;
        }

        return session;
    }
}
