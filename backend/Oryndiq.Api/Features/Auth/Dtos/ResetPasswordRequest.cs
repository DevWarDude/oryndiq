namespace Oryndiq.Api.Features.Auth.Dtos;

public sealed record ResetPasswordRequest(
    Guid UserId,
    string? Token,
    string? NewPassword
);
