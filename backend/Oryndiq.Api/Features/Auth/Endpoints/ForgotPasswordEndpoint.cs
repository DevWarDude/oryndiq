using System.ComponentModel.DataAnnotations;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Oryndiq.Api.Features.Auth.Dtos;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Auth.Services;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class ForgotPasswordEndpoint
{
    public static async Task<IResult> HandleAsync(
        ForgotPasswordRequest request,
        UserManager<ApplicationUser> userManager,
        ITransactionalEmailSender emailSender,
        AuthEmailLinks links,
        CancellationToken cancellationToken)
    {
        var email = request.Email?.Trim();

        if (string.IsNullOrWhiteSpace(email)
            || email.Length > 256
            || !new EmailAddressAttribute().IsValid(email))
        {
            return Results.BadRequest(new
            {
                Message = "A valid email address is required."
            });
        }

        var user = await userManager.FindByEmailAsync(email);

        if (user is null || !user.EmailConfirmed)
        {
            return GenericResponse();
        }

        var token = await userManager
            .GeneratePasswordResetTokenAsync(user);

        var encodedToken = WebEncoders.Base64UrlEncode(
            Encoding.UTF8.GetBytes(token));

        await emailSender.SendAsync(
            user.Email!,
            "Reset your Oryndiq password",
            $"""
            We received a request to reset your Oryndiq password.

            Reset password: {links.PasswordReset(user.Id, encodedToken)}

            If you did not request a password reset,
            you can safely ignore this email.
            """,
            cancellationToken);

        return GenericResponse();
    }

    private static IResult GenericResponse()
    {
        return Results.Ok(new
        {
            Message = "If an eligible account exists, a password reset email will be sent."
        });
    }
}
