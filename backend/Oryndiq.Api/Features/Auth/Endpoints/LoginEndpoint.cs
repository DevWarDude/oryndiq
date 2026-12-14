using Microsoft.AspNetCore.Identity;
using Oryndiq.Api.Features.Auth.Dtos;
using Oryndiq.Api.Features.Auth.Entities;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class LoginEndpoint
{
    public static async Task<IResult> HandleAsync(
        LoginRequest request,
        SignInManager<ApplicationUser> signInManager)
    {
        var email = request.Email?.Trim();
        var password = request.Password;

        if (string.IsNullOrWhiteSpace(email)
            || email.Length > 256
            || string.IsNullOrWhiteSpace(password)
            || password.Length > 128)
        {
            return InvalidCredentialsResponse();
        }

        var result = await signInManager.PasswordSignInAsync(
            email,
            password,
            isPersistent: false,
            lockoutOnFailure: true);

        if (!result.Succeeded)
        {
            return InvalidCredentialsResponse();
        }

        return Results.Ok(new
        {
            Message = "Login successful."
        });
    }

    private static IResult InvalidCredentialsResponse()
    {
        return Results.Json(new
        {
            Message = "Invalid credentials or account unavailable."
        }, statusCode: StatusCodes.Status401Unauthorized);
    }
}
