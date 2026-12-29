using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using Oryndiq.Api.Features.Auth.Dtos;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Auth.Services;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class ResendVerificationEndpoint
{
    public static async Task<IResult> HandleAsync(
        ResendVerificationRequest request,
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

        if (user is null || user.EmailConfirmed)
        {
            return GenericResponse();
        }

        await VerificationEmail.SendAsync(
            user,
            userManager,
            emailSender,
            links,
            cancellationToken);

        return GenericResponse();
    }

    private static IResult GenericResponse()
    {
        return Results.Ok(new
        {
            Message = "If an unverified account exists, a verification email will be sent."
        });
    }
}
