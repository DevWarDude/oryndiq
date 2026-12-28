using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Oryndiq.Api.Infrastructure.Email;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class ProductionEmailOptionsTests
{
    [Theory]
    [InlineData("465")]
    [InlineData("587")]
    public void ValidConfiguration_ResolvesEmailSender(
        string port)
    {
        var configuration = ValidConfiguration();
        configuration["TransactionalEmail:Port"] = port;

        using var provider = CreateProvider(configuration);
        using var scope = provider.CreateScope();

        var sender = scope.ServiceProvider
            .GetRequiredService<ITransactionalEmailSender>();

        Assert.IsType<SmtpEmailSender>(sender);
    }

    [Theory]
    [InlineData("Host", "")]
    [InlineData("Host", "https://smtp.example.com")]
    [InlineData("Port", "25")]
    [InlineData("Username", "")]
    [InlineData("Password", "")]
    [InlineData("FromAddress", "invalid")]
    [InlineData("FromName", "")]
    public void InvalidConfiguration_IsRejected(
        string key,
        string value)
    {
        var configuration = ValidConfiguration();

        configuration[$"TransactionalEmail:{key}"] = value;

        using var provider = CreateProvider(configuration);

        Assert.Throws<OptionsValidationException>(() =>
        {
            _ = provider
                .GetRequiredService<IOptions<SmtpEmailOptions>>()
                .Value;
        });
    }

    private static Dictionary<string, string?>
        ValidConfiguration() => new()
        {
            ["TransactionalEmail:Host"] = "smtp.example.com",
            ["TransactionalEmail:Port"] = "587",
            ["TransactionalEmail:Username"] = "test-user",
            ["TransactionalEmail:Password"] = "test-password",
            ["TransactionalEmail:FromAddress"] =
                "no-reply@example.com",
            ["TransactionalEmail:FromName"] = "Oryndiq"
        };

    private static ServiceProvider CreateProvider(
        Dictionary<string, string?> values)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(values)
            .Build();

        var services = new ServiceCollection();

        services.AddSingleton<IConfiguration>(configuration);
        services.AddProductionEmail();

        return services.BuildServiceProvider();
    }
}
