using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.Features.Auth.Services;

public static class VerificationEmail
{
    public static async Task SendAsync(
        ApplicationUser user,
        UserManager<ApplicationUser> userManager,
        ITransactionalEmailSender emailSender,
        AuthEmailLinks links,
        CancellationToken cancellationToken)
    {
        var token = await userManager
            .GenerateEmailConfirmationTokenAsync(user);

        var encodedToken = WebEncoders.Base64UrlEncode(
            Encoding.UTF8.GetBytes(token));

        await emailSender.SendAsync(
            user.Email!,
            "Verify your Oryndiq account",
            $"""
            Welcome to Oryndiq!

            Please verify your email address.

            Verify email: {links.Verification(user.Id, encodedToken)}

            If you did not request this email,
            you can ignore it.
            """,
            cancellationToken);
    }
}
