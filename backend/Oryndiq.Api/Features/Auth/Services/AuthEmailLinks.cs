namespace Oryndiq.Api.Features.Auth.Services;

public sealed class AuthEmailLinks
{
    private readonly string _origin;

    public AuthEmailLinks(
        string? configuredOrigin,
        bool isDevelopment)
    {
        if (isDevelopment &&
            string.IsNullOrWhiteSpace(configuredOrigin))
        {
            configuredOrigin = "http://localhost:3000";
        }

        if (!Uri.TryCreate(
                configuredOrigin,
                UriKind.Absolute,
                out var origin) ||
            (origin.Scheme != Uri.UriSchemeHttps &&
                !(isDevelopment &&
                  origin.Scheme == Uri.UriSchemeHttp &&
                  origin.IsLoopback)) ||
            (!isDevelopment && origin.IsLoopback) ||
            string.IsNullOrWhiteSpace(origin.Host) ||
            !string.IsNullOrEmpty(origin.UserInfo) ||
            origin.AbsolutePath != "/" ||
            !string.IsNullOrEmpty(origin.Query) ||
            !string.IsNullOrEmpty(origin.Fragment))
        {
            throw new InvalidOperationException(
                "A valid trusted web origin is required for authentication links.");
        }

        _origin = origin.GetLeftPart(UriPartial.Authority);
    }

    public string Verification(Guid userId, string token)
        => CreateLink("/verify-email", userId, token);

    public string PasswordReset(Guid userId, string token)
        => CreateLink("/reset-password", userId, token);

    private string CreateLink(
        string path,
        Guid userId,
        string token)
    {
        var builder = new UriBuilder(_origin)
        {
            Path = path,
            Fragment =
                $"userId={userId:D}&token={Uri.EscapeDataString(token)}"
        };

        return builder.Uri.AbsoluteUri;
    }
}
