using Microsoft.AspNetCore.Mvc;
using Oryndiq.Api.Features.Events.Endpoints;
using Oryndiq.Api.Features.Events.Security;

namespace Oryndiq.Api.Features.Events;

public static class EventEndpointExtensions
{
    public static void MapEventEndpoints(
        this WebApplication app)
    {
        if (!app.Environment.IsDevelopment())
        {
            return;
        }

        var group = app.MapGroup("/api/events")
            .WithTags("Events");

        group.MapPost("/", IngestEventEndpoint.HandleAsync)
            .AllowAnonymous()
            .RequireCors("TrackerDevelopment")
            .RequireRateLimiting(
                EventIngestionRateLimitPolicy.Name)
            .WithMetadata(
                new RequestSizeLimitAttribute(16 * 1024));
    }
}
