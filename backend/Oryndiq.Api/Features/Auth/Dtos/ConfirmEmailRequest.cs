namespace Oryndiq.Api.Features.Auth.Dtos;

public sealed record ConfirmEmailRequest(
    Guid UserId,
    string? Token
);
