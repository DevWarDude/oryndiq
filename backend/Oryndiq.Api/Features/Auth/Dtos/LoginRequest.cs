namespace Oryndiq.Api.Features.Auth.Dtos;

public sealed record LoginRequest(
    string? Email,
    string? Password
);
