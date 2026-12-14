using System.Collections.Concurrent;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.IntegrationTests.Infrastructure;

public sealed record SentEmail(
    string Recipient,
    string Subject,
    string Body
);

public sealed class FakeEmailSender
    : ITransactionalEmailSender
{
    public ConcurrentQueue<SentEmail> Messages { get; } = new();

    public Task SendAsync(
        string recipient,
        string subject,
        string body,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        Messages.Enqueue(new SentEmail(
            recipient,
            subject,
            body));

        return Task.CompletedTask;
    }
}
