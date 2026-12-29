using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Auth;
using Oryndiq.Api.Features.Auth.Services;
using Oryndiq.Api.Features.Auth.Security;
using Oryndiq.Api.Infrastructure.ErrorHandling;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.Infrastructure.Security;
using Oryndiq.Api.Features.Sites;
using Oryndiq.Api.Features.Events;
using Microsoft.AspNetCore.RateLimiting;
using Oryndiq.Api.Features.Events.Security;
using Oryndiq.Api.Features.Analytics;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.Configure<RouteHandlerOptions>(options =>
{
    options.ThrowOnBadRequest = true;
});

var connectionString = builder.Configuration
    .GetConnectionString("OryndiqDatabase")
    ?? throw new InvalidOperationException(
        "Database connection string is missing."
    );

builder.Services.AddDbContext<OryndiqDbContext>(options =>
    options.UseNpgsql(connectionString));

builder.Services.AddOryndiqDataProtection(
    builder.Configuration,
    builder.Environment.IsDevelopment());

builder.Services.AddOryndiqTrustedProxy(
    builder.Configuration,
    builder.Environment.IsDevelopment());

builder.Services.AddOryndiqAuth(builder.Environment);

builder.Services.AddSingleton(new AuthEmailLinks(
    builder.Configuration["AuthLinks:WebOrigin"],
    builder.Environment.IsDevelopment()));
builder.Services.AddAuthRateLimiting();

builder.Services.AddSingleton(
    _ => new TrackerIngestionLimits());

builder.Services.AddSingleton(
    new TrackerOriginPolicy(
        builder.Environment.IsDevelopment()));

builder.Services.AddRateLimiter(options =>
{
    options.AddPolicy<string, EventIngestionRateLimitPolicy>(
        EventIngestionRateLimitPolicy.Name);
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("TrackerDevelopment", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5500",
                "http://127.0.0.1:5500")
            .WithMethods("POST")
            .WithHeaders("Content-Type", "Accept", "Origin")
            .WithExposedHeaders("Retry-After");
    });
});

var app = builder.Build();


if (!app.Environment.IsDevelopment())
{
    app.UseForwardedHeaders();
}

app.UseExceptionHandler();

app.UseOryndiqAuthTransport(
    app.Environment.IsDevelopment());

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}



app.UseRouting();

app.UseCors();

app.UseAuthentication();

app.UseRateLimiter();

app.UseMiddleware<TrackerConcurrencyMiddleware>();

app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new
{
    Service = "Oryndiq API",
    Status = "Healthy"
}));

app.MapGet("/health/ready", async (
    OryndiqDbContext db,
    CancellationToken cancellationToken) =>
{
    var canConnect = await db.Database
        .CanConnectAsync(cancellationToken);

    if (!canConnect)
    {
        return Results.Json(new
        {
            Status = "Unhealthy"
        }, statusCode: 503);
    }

    return Results.Ok(new
    {
        Status = "Healthy",
        Database = "Connected"
    });
});

app.MapAuthEndpoints();
app.MapSiteEndpoints();
app.MapEventEndpoints();
app.MapAnalyticsEndpoints();

if (app.Environment.IsDevelopment())
{
    var trackerPath = Path.GetFullPath(
        Path.Combine(
            app.Environment.ContentRootPath,
            "..",
            "..",
            "tracker",
            "dist",
            "tracker.js"));

    app.MapGet("/tracker.js", IResult (HttpContext context) =>
    {
        context.Response.Headers.CacheControl = "no-store";

        if (!File.Exists(trackerPath))
        {
            return Results.NotFound(new
            {
                Message = "Tracking SDK has not been built."
            });
        }

        return Results.File(
            trackerPath,
            contentType: "text/javascript; charset=utf-8");
    })
    .AllowAnonymous()
    .ExcludeFromDescription();
}

app.Run();

public partial class Program { }
