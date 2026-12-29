using Microsoft.AspNetCore.Mvc;
using Oryndiq.Api.Features.Events.Endpoints;
using Oryndiq.Api.Features.Events.Security;

namespace Oryndiq.Api.Features.Events;

public static class EventEndpointExtensions
{
    public static void MapEventEndpoints(
        this WebApplication app)
    {
        var development =
            app.Environment.IsDevelopment();

        if (!TrackerDelivery.IsEnabled(
                app.Configuration,
                development))
        {
            return;
        }

        var trackerPath = TrackerDelivery.ResolveScriptPath(
            app.Configuration,
            development,
            app.Environment.ContentRootPath);

        var corsPolicy = development
            ? TrackerDelivery.DevelopmentCors
            : TrackerDelivery.ProductionCors;

        var group = app.MapGroup("/api/events")
            .WithTags("Events");

        group.MapPost("/", IngestEventEndpoint.HandleAsync)
            .AllowAnonymous()
            .RequireCors(corsPolicy)
            .RequireRateLimiting(
                EventIngestionRateLimitPolicy.Name)
            .WithMetadata(
                new RequestSizeLimitAttribute(16 * 1024));

        group.MapMethods(
                "/",
                new[] { "OPTIONS" },
                () => Results.NoContent())
            .AllowAnonymous()
            .RequireCors(corsPolicy)
            .ExcludeFromDescription();

        app.MapGet("/tracker.js", IResult (HttpContext context) =>
        {
            context.Response.Headers.CacheControl =
                "no-store";

            context.Response.Headers["X-Content-Type-Options"] =
                "nosniff";

            context.Response.Headers["Cross-Origin-Resource-Policy"] =
                "cross-origin";

            if (!File.Exists(trackerPath))
            {
                return Results.NotFound(new
                {
                    Message = "Tracking SDK is unavailable."
                });
            }

            return Results.File(
                trackerPath,
                contentType:
                    "application/javascript; charset=utf-8");
        })
        .AllowAnonymous()
        .ExcludeFromDescription();
    }
}
