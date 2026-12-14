using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Oryndiq.Api.Features.Auth.Dtos;
using Oryndiq.Api.Features.Auth.Entities;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class ResetPasswordEndpoint
{
    public static async Task<IResult> HandleAsync(
        ResetPasswordRequest request,
        UserManager<ApplicationUser> userManager)
    {
        var encodedToken = request.Token;
        var password = request.NewPassword;

        if (request.UserId == Guid.Empty
            || string.IsNullOrWhiteSpace(encodedToken)
            || encodedToken.Length > 4096)
        {
            return InvalidTokenResponse();
        }

        if (string.IsNullOrWhiteSpace(password)
            || password.Length < 15
            || password.Length > 128)
        {
            return Results.BadRequest(new
            {
                Message = "Password must be between 15 and 128 characters."
            });
        }

        string token;

        try
        {
            token = Encoding.UTF8.GetString(
                WebEncoders.Base64UrlDecode(encodedToken));
        }
        catch (FormatException)
        {
            return InvalidTokenResponse();
        }

        var user = await userManager.FindByIdAsync(
            request.UserId.ToString());

        if (user is null || !user.EmailConfirmed)
        {
            return InvalidTokenResponse();
        }

        var result = await userManager.ResetPasswordAsync(
            user,
            token,
            password);

        if (!result.Succeeded)
        {
            return InvalidTokenResponse();
        }

        return Results.Ok(new
        {
            Message = "Password reset successfully. You can now sign in."
        });
    }

    private static IResult InvalidTokenResponse()
    {
        return Results.BadRequest(new
        {
            Message = "Password reset could not be completed."
        });
    }
}
