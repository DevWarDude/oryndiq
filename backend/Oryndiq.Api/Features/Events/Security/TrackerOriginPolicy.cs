namespace Oryndiq.Api.Features.Events.Security;

public sealed class TrackerOriginPolicy(bool isDevelopment)
{
    public bool TryResolve(
        HttpRequest request,
        out string? requiredDomain)
    {
        requiredDomain = null;

        if (isDevelopment)
        {
            return true;
        }

        if (!request.Headers.TryGetValue("Origin", out var origins) ||
            origins.Count != 1 ||
            !TryGetHttpsHost(origins[0], out var hostname))
        {
            return false;
        }

        requiredDomain = hostname;

        return true;
    }

    public static bool TryGetHttpsHost(
        string? origin,
        out string hostname)
    {
        hostname = string.Empty;

        const string prefix = "https://";

        if (origin is null ||
            !origin.StartsWith(
                prefix,
                StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var candidate = origin[prefix.Length..];

        if (candidate.Length is 0 or > 253)
        {
            return false;
        }

        var labels = candidate.Split('.');

        if (labels.Length < 2)
        {
            return false;
        }

        var valid = labels.All(label =>
            label.Length is >= 1 and <= 63 &&
            !label.StartsWith('-') &&
            !label.EndsWith('-') &&
            label.All(character =>
                char.IsAsciiLetterOrDigit(character) ||
                character == '-'))
            && labels[^1].Any(char.IsAsciiLetter);

        if (!valid)
        {
            return false;
        }

        hostname = candidate.ToLowerInvariant();

        return true;
    }
}
