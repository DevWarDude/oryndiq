using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Features.Auth;
using Oryndiq.Api.Features.Auth.Security;
using Oryndiq.Api.Features.Auth.Services;
using Oryndiq.Api.Infrastructure.Persistence;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class AuthActivationTests
{
    [Theory]
    [InlineData("Development", null, true)]
    [InlineData("Development", "false", true)]
    [InlineData("Production", null, false)]
    [InlineData("Production", "false", false)]
    [InlineData("Production", "true", true)]
    [InlineData("Staging", "true", true)]
    public async Task PublicAuthRoutes_RespectActivation(
        string environment,
        string? setting,
        bool expectedEnabled)
    {
        var builder = WebApplication.CreateBuilder(
            new WebApplicationOptions
            {
                EnvironmentName = environment,
                Args = []
            });

        builder.Configuration.AddInMemoryCollection(
            new Dictionary<string, string?>
            {
                ["Authentication:EnablePublicFlows"] = setting
            });

        // Endpoint metadata tests never connect to a database.
        builder.Services.AddDbContext<OryndiqDbContext>(options =>
            options.UseNpgsql(
                "Host=127.0.0.1;Port=1;Database=route_test;" +
                "Username=test;Password=test"));

        builder.Services.AddOryndiqAuth(
            builder.Environment);

        builder.Services.AddAuthRateLimiting();

        builder.Services.AddSingleton(
            new AuthEmailLinks(
                "https://oryndiq.example.com",
                environment == "Development"));

        await using var app = builder.Build();

        app.MapAuthEndpoints();

        var routes = ((IEndpointRouteBuilder)app)
            .DataSources
            .SelectMany(source => source.Endpoints)
            .OfType<RouteEndpoint>()
            .ToArray();

        var posts = routes
            .Where(route =>
                route.Metadata
                    .GetMetadata<HttpMethodMetadata>()?
                    .HttpMethods.Contains("POST") == true)
            .Select(route =>
                route.RoutePattern.RawText!.TrimStart('/'))
            .ToHashSet();

        var publicRoutes = new[]
        {
            "api/auth/register",
            "api/auth/confirm-email",
            "api/auth/login",
            "api/auth/resend-verification",
            "api/auth/forgot-password",
            "api/auth/reset-password"
        };

        foreach (var route in publicRoutes)
        {
            Assert.Equal(
                expectedEnabled,
                posts.Contains(route));
        }

        Assert.Contains("api/auth/logout", posts);

        Assert.Equal(
            expectedEnabled ? 7 : 1,
            posts.Count);
    }

    [Theory]
    [InlineData("")]
    [InlineData("yes")]
    [InlineData("1")]
    public void InvalidProductionConfiguration_IsRejected(
        string setting)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["Authentication:EnablePublicFlows"] = setting
                })
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            AuthActivation.PublicFlowsEnabled(
                configuration,
                false));
    }

    [Theory]
    [InlineData(false, "http", "/api/auth/login", false)]
    [InlineData(false, "http", "/API/AUTH/CSRF", false)]
    [InlineData(false, "https", "/api/auth/login", true)]
    [InlineData(true, "http", "/api/auth/login", true)]
    [InlineData(false, "http", "/health", true)]
    [InlineData(false, "http", "/api/authentic-other", true)]
    public async Task AuthTransport_RequiresHttpsOutsideDevelopment(
        bool isDevelopment,
        string scheme,
        string path,
        bool expectedAllowed)
    {
        using var services = new ServiceCollection()
            .AddLogging()
            .BuildServiceProvider();

        var app = new ApplicationBuilder(services);

        app.UseOryndiqAuthTransport(isDevelopment);

        app.Run(context =>
        {
            context.Response.StatusCode =
                StatusCodes.Status204NoContent;

            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext
        {
            RequestServices = services
        };

        context.Request.Scheme = scheme;
        context.Request.Path = path;

        using var responseBody = new MemoryStream();

        context.Response.Body = responseBody;

        await app.Build()(context);

        Assert.Equal(
            expectedAllowed
                ? StatusCodes.Status204NoContent
                : StatusCodes.Status400BadRequest,
            context.Response.StatusCode);

        if (!expectedAllowed)
        {
            Assert.Equal(
                "no-store",
                context.Response.Headers.CacheControl.ToString());
        }
    }
}
