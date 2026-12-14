namespace Oryndiq.Api.Infrastructure.Email;

public interface ITransactionalEmailSender
{
    Task SendAsync(
        string recipient,
        string subject,
        string body,
        CancellationToken cancellationToken = default);
}
