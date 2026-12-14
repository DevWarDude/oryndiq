using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Oryndiq.Api.Features.Auth.Dtos;
using Oryndiq.Api.Features.Auth.Entities;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class ConfirmEmailEndpoint
{
    public static async Task<IResult> HandleAsync(
        ConfirmEmailRequest request,
        UserManager<ApplicationUser> userManager)
    {
        var encodedToken = request.Token;

        if (request.UserId == Guid.Empty
            || string.IsNullOrWhiteSpace(encodedToken)
            || encodedToken.Length > 4096)
        {
            return InvalidTokenResponse();
        }

        string decodedToken;

        try
        {
            decodedToken = Encoding.UTF8.GetString(
                WebEncoders.Base64UrlDecode(encodedToken));
        }
        catch (FormatException)
        {
            return InvalidTokenResponse();
        }

        var user = await userManager.FindByIdAsync(
            request.UserId.ToString());

        if (user is null)
        {
            return InvalidTokenResponse();
        }

        var result = await userManager.ConfirmEmailAsync(
            user,
            decodedToken);

        if (!result.Succeeded)
        {
            return InvalidTokenResponse();
        }

        return Results.Ok(new
        {
            Message = "Email verified successfully. You can now sign in."
        });
    }

    private static IResult InvalidTokenResponse()
    {
        return Results.BadRequest(new
        {
            Message = "Invalid or expired verification token."
        });
    }
}
