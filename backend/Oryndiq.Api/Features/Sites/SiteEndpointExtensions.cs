using Oryndiq.Api.Features.Auth.Security;
using Oryndiq.Api.Features.Sites.Endpoints;

namespace Oryndiq.Api.Features.Sites;

public static class SiteEndpointExtensions
{
    public static void MapSiteEndpoints(
        this WebApplication app)
    {
        var group = app.MapGroup("/api/sites")
            .WithTags("Sites")
            .RequireAuthorization();

        group.MapPost("/", CreateSiteEndpoint.HandleAsync)
            .AddEndpointFilter<CsrfProtectionFilter>();

        group.MapGet("/", GetSitesEndpoint.HandleAsync);

        group.MapGet("/{id:guid}", GetSiteByIdEndpoint.HandleAsync);

        group.MapPatch("/{id:guid}", UpdateSiteEndpoint.HandleAsync)
            .AddEndpointFilter<CsrfProtectionFilter>();

        group.MapDelete("/{id:guid}", DeactivateSiteEndpoint.HandleAsync)
            .AddEndpointFilter<CsrfProtectionFilter>();
    }
}
