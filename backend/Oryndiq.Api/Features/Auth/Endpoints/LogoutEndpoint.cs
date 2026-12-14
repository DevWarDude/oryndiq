using Microsoft.AspNetCore.Identity;
using Oryndiq.Api.Features.Auth.Entities;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class LogoutEndpoint
{
    public static async Task<IResult> HandleAsync(
        SignInManager<ApplicationUser> signInManager)
    {
        await signInManager.SignOutAsync();

        return Results.Ok(new
        {
            Message = "Logout successful."
        });
    }
}
