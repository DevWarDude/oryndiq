using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Oryndiq.Api.Features.Auth.Dtos;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Auth.Services;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.Features.Auth.Endpoints;

public static class RegisterEndpoint
{
    public static async Task<IResult> HandleAsync(
        RegisterRequest request,
        UserManager<ApplicationUser> userManager,
        ITransactionalEmailSender emailSender,
        AuthEmailLinks links,
        CancellationToken cancellationToken)
    {
        var email = request.Email?.Trim();
        var password = request.Password;

        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(email)
            || email.Length > 256
            || !new EmailAddressAttribute().IsValid(email))
        {
            errors["email"] =
                ["A valid email address is required."];
        }

        if (string.IsNullOrWhiteSpace(password)
            || password.Length < 15
            || password.Length > 128)
        {
            errors["password"] =
                ["Password must be between 15 and 128 characters."];
        }

        if (errors.Count > 0)
        {
            return Results.ValidationProblem(errors);
        }

        var user = new ApplicationUser
        {
            Id = Guid.CreateVersion7(),
            UserName = email!,
            Email = email!,
            EmailConfirmed = false
        };

        IdentityResult result;

        try
        {
            result = await userManager.CreateAsync(
                user,
                password!);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "UserNameIndex"
            })
        {
            return RegistrationResponse();
        }

        if (!result.Succeeded)
        {
            var duplicateAccount = result.Errors.Any(error =>
                error.Code is
                    nameof(IdentityErrorDescriber.DuplicateEmail)
                    or nameof(IdentityErrorDescriber.DuplicateUserName));

            if (duplicateAccount)
            {
                return RegistrationResponse();
            }

            return Results.BadRequest(new
            {
                Message = "Registration could not be completed with the supplied details."
            });
        }

        await VerificationEmail.SendAsync(
            user,
            userManager,
            emailSender,
            links,
            cancellationToken);

        return RegistrationResponse();
    }

    private static IResult RegistrationResponse()
    {
        return Results.Ok(new
        {
            Message = "Registration request received. Email verification is required before signing in."
        });
    }
}
