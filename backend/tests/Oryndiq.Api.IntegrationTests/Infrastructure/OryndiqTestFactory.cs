using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.IntegrationTests.Infrastructure;

public sealed class OryndiqTestFactory(
    string connectionString)
    : WebApplicationFactory<Program>
{
    protected override IHost CreateHost(IHostBuilder builder)
    {
        builder.ConfigureHostConfiguration(configuration =>
        {
            configuration.AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["ConnectionStrings:OryndiqDatabase"] =
                        connectionString,
                    ["AuthLinks:WebOrigin"] =
                        "http://localhost:3000"
                });
        });

        return base.CreateHost(builder);
    }

    protected override void ConfigureWebHost(
        IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<ITransactionalEmailSender>();

            services.AddSingleton<FakeEmailSender>();

            services.AddSingleton<ITransactionalEmailSender>(
                provider => provider
                    .GetRequiredService<FakeEmailSender>());
        });
    }
}
