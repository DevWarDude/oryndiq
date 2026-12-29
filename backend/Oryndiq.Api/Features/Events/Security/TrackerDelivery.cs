namespace Oryndiq.Api.Features.Events.Security;

public static class TrackerDelivery
{
    public const string DevelopmentCors = "TrackerDevelopment";
    public const string ProductionCors = "TrackerProduction";

    public static bool IsEnabled(
        IConfiguration configuration,
        bool isDevelopment)
    {
        if (isDevelopment)
        {
            return true;
        }

        var setting =
            configuration["Tracker:EnablePublicIngestion"];

        if (setting is null)
        {
            return false;
        }

        if (!bool.TryParse(setting, out var enabled))
        {
            throw new InvalidOperationException(
                "Tracker:EnablePublicIngestion must be true or false.");
        }

        return enabled;
    }

    public static string ResolveScriptPath(
        IConfiguration configuration,
        bool isDevelopment,
        string contentRoot)
    {
        if (isDevelopment)
        {
            return Path.GetFullPath(
                Path.Combine(
                    contentRoot,
                    "..",
                    "..",
                    "tracker",
                    "dist",
                    "tracker.js"));
        }

        var path = configuration["Tracker:ScriptPath"];

        if (string.IsNullOrWhiteSpace(path) ||
            !Path.IsPathFullyQualified(path) ||
            !File.Exists(path) ||
            new FileInfo(path).Length == 0)
        {
            throw new InvalidOperationException(
                "An existing absolute tracker script path is required.");
        }

        return path;
    }

    public static IServiceCollection AddOryndiqTrackerCors(
        this IServiceCollection services)
    {
        services.AddCors(options =>
        {
            options.AddPolicy(DevelopmentCors, policy =>
            {
                policy.WithOrigins(
                        "http://localhost:5500",
                        "http://127.0.0.1:5500")
                    .WithMethods("POST")
                    .WithHeaders("Content-Type", "Accept", "Origin")
                    .WithExposedHeaders("Retry-After");
            });

            options.AddPolicy(ProductionCors, policy =>
            {
                policy.SetIsOriginAllowed(origin =>
                        TrackerOriginPolicy.TryGetHttpsHost(
                            origin,
                            out _))
                    .WithMethods("POST")
                    .WithHeaders("Content-Type", "Accept", "Origin")
                    .WithExposedHeaders("Retry-After")
                    .SetPreflightMaxAge(
                        TimeSpan.FromMinutes(5));
            });
        });

        return services;
    }

    public static IApplicationBuilder UseOryndiqTrackerTransport(
        this IApplicationBuilder app,
        bool isDevelopment)
    {
        if (isDevelopment)
        {
            return app;
        }

        app.Use(async (context, next) =>
        {
            var path = context.Request.Path;

            var isTracker =
                path.StartsWithSegments("/api/events") ||
                path.StartsWithSegments("/tracker.js");

            if (isTracker && !context.Request.IsHttps)
            {
                context.Response.StatusCode =
                    StatusCodes.Status400BadRequest;

                context.Response.Headers.CacheControl =
                    "no-store";

                return;
            }

            await next(context);
        });

        return app;
    }
}
