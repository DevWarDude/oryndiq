using System.Net.Mail;

namespace Oryndiq.Api.Infrastructure.Email;

public static class EmailServiceExtensions
{
    public static IServiceCollection AddProductionEmail(
        this IServiceCollection services)
    {
        services.AddOptions<SmtpEmailOptions>()
            .BindConfiguration(SmtpEmailOptions.SectionName)
            .Validate(options =>
                !string.IsNullOrWhiteSpace(options.Host) &&
                Uri.CheckHostName(options.Host) !=
                    UriHostNameType.Unknown,
                "A valid SMTP host is required.")
            .Validate(options =>
                options.Port is 465 or 587,
                "SMTP must use TLS port 465 or 587.")
            .Validate(options =>
                !string.IsNullOrWhiteSpace(options.Username),
                "SMTP username is required.")
            .Validate(options =>
                !string.IsNullOrWhiteSpace(options.Password),
                "SMTP password is required.")
            .Validate(options =>
                MailAddress.TryCreate(
                    options.FromAddress,
                    out var address) &&
                address.Address == options.FromAddress,
                "A valid sender email address is required.")
            .Validate(options =>
                !string.IsNullOrWhiteSpace(options.FromName) &&
                !options.FromName.Contains('\r') &&
                !options.FromName.Contains('\n'),
                "A valid sender name is required.")
            .ValidateOnStart();

        services.AddScoped<
            ITransactionalEmailSender,
            SmtpEmailSender>();

        return services;
    }
}
