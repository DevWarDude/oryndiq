using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Auth;
using Oryndiq.Api.Features.Auth.Security;
using Oryndiq.Api.Infrastructure.ErrorHandling;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.Features.Sites;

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

builder.Services.AddOryndiqAuth(builder.Environment);
builder.Services.AddAuthRateLimiting();

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}



app.UseRouting();
app.UseAuthentication();
app.UseRateLimiter();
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

app.Run();

public partial class Program { }
