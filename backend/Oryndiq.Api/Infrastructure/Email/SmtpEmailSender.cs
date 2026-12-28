using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace Oryndiq.Api.Infrastructure.Email;

public sealed class SmtpEmailSender(
    IOptions<SmtpEmailOptions> configuration
) : ITransactionalEmailSender
{
    private readonly SmtpEmailOptions _options = configuration.Value;

    public async Task SendAsync(
        string recipient,
        string subject,
        string body,
        CancellationToken cancellationToken = default)
    {
        using var timeout =
            CancellationTokenSource.CreateLinkedTokenSource(
                cancellationToken);

        timeout.CancelAfter(TimeSpan.FromSeconds(10));

        var token = timeout.Token;

        var message = new MimeMessage();

        message.From.Add(new MailboxAddress(
            _options.FromName,
            _options.FromAddress));

        message.To.Add(MailboxAddress.Parse(recipient));

        message.Subject = subject;

        message.Body = new TextPart("plain")
        {
            Text = body
        };

        var security = _options.Port == 465
            ? SecureSocketOptions.SslOnConnect
            : SecureSocketOptions.StartTls;

        using var client = new SmtpClient();

        client.Timeout = 10000;

        await client.ConnectAsync(
            _options.Host,
            _options.Port,
            security,
            token);

        await client.AuthenticateAsync(
            _options.Username,
            _options.Password,
            token);

        await client.SendAsync(
            new SendRequest(message),
            token);

        await client.DisconnectAsync(true, token);
    }
}
