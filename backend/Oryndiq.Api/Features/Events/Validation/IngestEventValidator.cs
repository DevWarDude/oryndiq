using Oryndiq.Api.Features.Events.Dtos;

namespace Oryndiq.Api.Features.Events.Validation;

public static class IngestEventValidator
{
    public static Dictionary<string, string[]> Validate(
        IngestEventRequest request,
        DateTimeOffset now)
    {
        var errors = new Dictionary<string, string[]>();

        // Validate identifiers
        if (request.PublicTrackingId is null ||
            request.PublicTrackingId == Guid.Empty)
        {
            errors["publicTrackingId"] =
                ["A valid public tracking ID is required."];
        }

        if (request.ClientEventId is null ||
            request.ClientEventId == Guid.Empty)
        {
            errors["clientEventId"] =
                ["A valid client event ID is required."];
        }

        if (request.ClientSessionId is null ||
            request.ClientSessionId == Guid.Empty)
        {
            errors["clientSessionId"] =
                ["A valid client session ID is required."];
        }

        // Validate event type
        if (request.EventType is not ("pageview" or "custom"))
        {
            errors["eventType"] =
                ["Event type must be pageview or custom."];
        }

        // Validate path
        if (request.Path is null ||
            !IsValidPath(request.Path))
        {
            errors["path"] =
                ["Provide a valid relative path of up to 2048 characters."];
        }

        // Validate custom event name
        if (request.EventType == "custom")
        {
            if (request.EventName is null ||
                !IsValidEventName(request.EventName))
            {
                errors["eventName"] =
                    ["Custom events require a valid event name of up to 100 characters."];
            }
        }

        // Pageviews must not contain an event name
        if (request.EventType == "pageview" &&
            request.EventName is not null)
        {
            errors["eventName"] =
                ["Pageview events must not include an event name."];
        }

        // Validate optional referrer
        if (request.Referrer is not null &&
            !IsValidHostname(request.Referrer))
        {
            errors["referrer"] =
                ["Referrer must be a valid hostname."];
        }

        // Validate timestamp
        if (request.OccurredAt is null)
        {
            errors["occurredAt"] =
                ["The event occurrence time is required."];
        }
        else if (request.OccurredAt.Value < now.AddHours(-24))
        {
            errors["occurredAt"] =
                ["Events cannot be older than 24 hours."];
        }
        else if (request.OccurredAt.Value > now.AddMinutes(5))
        {
            errors["occurredAt"] =
                ["Event occurrence time is too far in the future."];
        }

        return errors;
    }

    private static bool IsValidPath(string path)
    {
        if (path.Length is 0 or > 2048)
        {
            return false;
        }

        if (!path.StartsWith('/') ||
            path.StartsWith("//", StringComparison.Ordinal))
        {
            return false;
        }

        return !path.Any(character =>
            char.IsControl(character) ||
            char.IsWhiteSpace(character) ||
            character is '?' or '#' or '\\');
    }

    private static bool IsValidEventName(string name)
    {
        if (name.Length is 0 or > 100)
        {
            return false;
        }

        return name.All(character =>
            char.IsAsciiLetterOrDigit(character) ||
            character is '_' or '-' or '.');
    }

    private static bool IsValidHostname(string hostname)
    {
        if (hostname.Length is 0 or > 253)
        {
            return false;
        }

        var labels = hostname.Split('.');

        if (labels.Length < 2)
        {
            return false;
        }

        return labels.All(label =>
            label.Length is >= 1 and <= 63 &&
            !label.StartsWith('-') &&
            !label.EndsWith('-') &&
            label.All(character =>
                char.IsAsciiLetterOrDigit(character) ||
                character == '-'))
            && labels[^1].Any(char.IsAsciiLetter);
    }
}
