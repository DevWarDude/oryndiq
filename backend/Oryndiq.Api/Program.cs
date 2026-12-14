using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

var connectionString = builder.Configuration
    .GetConnectionString("OryndiqDatabase")
    ?? throw new InvalidOperationException(
        "Database connection string is missing."
    );

builder.Services.AddDbContext<OryndiqDbContext>(options =>
    options.UseNpgsql(connectionString));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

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

app.Run();
