using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Oryndiq.Api.Features.Auth.Endpoints;
using Oryndiq.Api.Features.Auth.Security;

namespace Oryndiq.Api.Features.Auth;

public static class AuthEndpointExtensions
{
    public static void MapAuthEndpoints(this WebApplication app)
    {
        var publicFlowsEnabled = AuthActivation.PublicFlowsEnabled(
            app.Configuration,
            app.Environment.IsDevelopment());

        var group = app.MapGroup("/api/auth")
            .WithTags("Authentication");

        group.MapGet("/me", (ClaimsPrincipal user) =>
        {
            return Results.Ok(new
            {
                Id = user.FindFirstValue(
                    ClaimTypes.NameIdentifier)
            });
        })
        .RequireAuthorization();

        group.MapGet("/csrf", (
            IAntiforgery antiforgery,
            HttpContext context) =>
        {
            var tokens = antiforgery.GetAndStoreTokens(context);

            context.Response.Headers.CacheControl = "no-store";

            return Results.Ok(new
            {
                Token = tokens.RequestToken
            });
        })
        .AllowAnonymous()
        .RequireRateLimiting(AuthRateLimiting.Csrf);

        group.MapPost(
            "/logout",
            LogoutEndpoint.HandleAsync)
            .RequireAuthorization()
            .AddEndpointFilter<CsrfProtectionFilter>();

        if (publicFlowsEnabled)
        {
            group.MapPost(
                "/register",
                RegisterEndpoint.HandleAsync)
                .AllowAnonymous()
                .RequireRateLimiting(AuthRateLimiting.Email)
                .AddEndpointFilter<CsrfProtectionFilter>();

            group.MapPost(
                "/confirm-email",
                ConfirmEmailEndpoint.HandleAsync)
                .AllowAnonymous()
                .RequireRateLimiting(AuthRateLimiting.Token)
                .AddEndpointFilter<CsrfProtectionFilter>();

            group.MapPost(
                "/login",
                LoginEndpoint.HandleAsync)
                .AllowAnonymous()
                .RequireRateLimiting(AuthRateLimiting.Login)
                .AddEndpointFilter<CsrfProtectionFilter>();

            group.MapPost(
                "/resend-verification",
                ResendVerificationEndpoint.HandleAsync)
                .AllowAnonymous()
                .RequireRateLimiting(AuthRateLimiting.Email)
                .AddEndpointFilter<CsrfProtectionFilter>();

            group.MapPost(
                "/forgot-password",
                ForgotPasswordEndpoint.HandleAsync)
                .AllowAnonymous()
                .RequireRateLimiting(AuthRateLimiting.Email)
                .AddEndpointFilter<CsrfProtectionFilter>();

            group.MapPost(
                "/reset-password",
                ResetPasswordEndpoint.HandleAsync)
                .AllowAnonymous()
                .RequireRateLimiting(AuthRateLimiting.Token)
                .AddEndpointFilter<CsrfProtectionFilter>();
        }
    }
}
