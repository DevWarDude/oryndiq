namespace Oryndiq.Api.Features.Auth.Security;

public static class AuthActivation
{
    public static bool PublicFlowsEnabled(
        IConfiguration configuration,
        bool isDevelopment)
    {
        if (isDevelopment)
        {
            return true;
        }

        var configuredValue =
            configuration["Authentication:EnablePublicFlows"];

        if (configuredValue is null)
        {
            return false;
        }

        if (!bool.TryParse(configuredValue, out var enabled))
        {
            throw new InvalidOperationException(
                "Authentication:EnablePublicFlows must be true or false.");
        }

        return enabled;
    }

    public static IApplicationBuilder UseOryndiqAuthTransport(
        this IApplicationBuilder app,
        bool isDevelopment)
    {
        if (isDevelopment)
        {
            return app;
        }

        app.Use(async (context, next) =>
        {
            if (context.Request.Path.StartsWithSegments("/api/auth") &&
                !context.Request.IsHttps)
            {
                context.Response.StatusCode =
                    StatusCodes.Status400BadRequest;

                context.Response.Headers.CacheControl =
                    "no-store";

                await context.Response.WriteAsJsonAsync(new
                {
                    Message = "Authentication requires HTTPS."
                });

                return;
            }

            await next(context);
        });

        return app;
    }
}
