using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace Oryndiq.Api.Infrastructure.Email;

public sealed class MailpitEmailSender(
    IWebHostEnvironment environment
) : ITransactionalEmailSender
{
    public async Task SendAsync(
        string recipient,
        string subject,
        string body,
        CancellationToken cancellationToken = default)
    {
        if (!environment.IsDevelopment())
        {
            throw new InvalidOperationException(
                "Mailpit is restricted to local development.");
        }

        var message = new MimeMessage();

        message.From.Add(new MailboxAddress(
            "Oryndiq",
            "no-reply@oryndiq.test"));

        message.To.Add(MailboxAddress.Parse(recipient));

        message.Subject = subject;

        message.Body = new TextPart("plain")
        {
            Text = body
        };

        using var client = new SmtpClient();

        client.Timeout = 10000;

        await client.ConnectAsync(
            "127.0.0.1",
            1026,
            SecureSocketOptions.None,
            cancellationToken);

        await client.SendAsync(
            new SendRequest(message),
            cancellationToken);

        await client.DisconnectAsync(
            true,
            cancellationToken);
    }
}
