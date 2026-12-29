using System.Net;
using Microsoft.AspNetCore.HttpOverrides;

namespace Oryndiq.Api.Infrastructure.Security;

public static class TrustedProxyExtensions
{
    public static IServiceCollection AddOryndiqTrustedProxy(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment)
    {
        if (isDevelopment)
        {
            return services;
        }

        var configuredAddress =
            configuration["ReverseProxy:TrustedAddress"];

        if (!IPAddress.TryParse(configuredAddress, out var address) ||
            address.Equals(IPAddress.Any) ||
            address.Equals(IPAddress.IPv6Any))
        {
            throw new InvalidOperationException(
                "An explicit trusted reverse proxy IP address is required.");
        }

        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders =
                ForwardedHeaders.XForwardedFor |
                ForwardedHeaders.XForwardedProto;

            options.ForwardLimit = 1;
            options.RequireHeaderSymmetry = true;

            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();

            options.KnownProxies.Add(address);
        });

        return services;
    }
}
