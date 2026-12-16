using Oryndiq.Api.Features.Analytics.Endpoints;

namespace Oryndiq.Api.Features.Analytics;

public static class AnalyticsEndpointExtensions
{
    public static void MapAnalyticsEndpoints(
        this WebApplication app)
    {
        var group = app
            .MapGroup("/api/sites/{siteId:guid}/analytics")
            .WithTags("Analytics")
            .RequireAuthorization();

        group.MapGet(
            "/summary",
            GetAnalyticsSummaryEndpoint.HandleAsync);

        group.MapGet(
            "/trends",
            GetDailyTrafficEndpoint.HandleAsync);

        group.MapGet(
            "/pages",
            GetPopularPagesEndpoint.HandleAsync);

        group.MapGet(
            "/sources",
            GetTrafficSourcesEndpoint.HandleAsync);

        group.MapGet(
            "/custom-events",
            GetCustomEventsEndpoint.HandleAsync);

        group.MapGet(
            "/engagement",
            GetEngagementEndpoint.HandleAsync);
    }
}
