using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Oryndiq.Api.Infrastructure.Security;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class TrustedProxyTests
{
    private const string ProxyIp = "10.0.0.10";
    private const string ClientIp = "198.51.100.20";

    [Theory]
    [InlineData(null)]
    [InlineData("invalid")]
    [InlineData("0.0.0.0")]
    [InlineData("::")]
    public void Production_RejectsInvalidProxy(string? address)
    {
        Assert.Throws<InvalidOperationException>(() =>
            new ServiceCollection()
                .AddOryndiqTrustedProxy(
                    Configuration(address),
                    false));
    }

    [Fact]
    public void Development_DoesNotRequireProxyConfiguration()
    {
        var services = new ServiceCollection();

        services.AddOryndiqTrustedProxy(
            Configuration(null),
            true);

        Assert.Empty(services);
    }

    [Fact]
    public void TrustedProxy_ResolvesClientIpAndHttps()
    {
        var options = CreateOptions();

        Assert.Equal(1, options.ForwardLimit);
        Assert.True(options.RequireHeaderSymmetry);
        Assert.Empty(options.KnownIPNetworks);
        Assert.Single(options.KnownProxies);

        var context = CreateContext(ProxyIp);

        context.Request.Headers["X-Forwarded-Host"] =
            "untrusted.example.com";

        ApplyForwarders(context, options);

        Assert.Equal(
            IPAddress.Parse(ClientIp),
            context.Connection.RemoteIpAddress);

        Assert.Equal("https", context.Request.Scheme);

        Assert.Equal(
            "oryndiq.example.com",
            context.Request.Host.Value);
    }

    [Theory]
    [InlineData("203.0.113.50")]
    [InlineData("127.0.0.1")]
    public void UntrustedPeer_CannotForgeClientIp(string peer)
    {
        var context = CreateContext(peer);

        ApplyForwarders(context, CreateOptions());

        Assert.Equal(
            IPAddress.Parse(peer),
            context.Connection.RemoteIpAddress);

        Assert.Equal("http", context.Request.Scheme);
    }

    [Fact]
    public void AsymmetricHeaders_AreNotApplied()
    {
        var context = CreateContext(ProxyIp);

        context.Request.Headers.Remove("X-Forwarded-Proto");

        ApplyForwarders(context, CreateOptions());

        Assert.Equal(
            IPAddress.Parse(ProxyIp),
            context.Connection.RemoteIpAddress);

        Assert.Equal("http", context.Request.Scheme);
    }

    [Fact]
    public void ForwardLimit_IgnoresAdditionalHops()
    {
        var context = CreateContext(ProxyIp);

        context.Request.Headers["X-Forwarded-For"] =
            $"203.0.113.99, {ClientIp}";

        context.Request.Headers["X-Forwarded-Proto"] =
            "http, https";

        ApplyForwarders(context, CreateOptions());

        Assert.Equal(
            IPAddress.Parse(ClientIp),
            context.Connection.RemoteIpAddress);

        Assert.Equal("https", context.Request.Scheme);
    }

    private static IConfiguration Configuration(string? address)
    {
        return new ConfigurationBuilder()
            .AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["ReverseProxy:TrustedAddress"] = address
                })
            .Build();
    }

    private static ForwardedHeadersOptions CreateOptions()
    {
        var services = new ServiceCollection();

        services.AddOryndiqTrustedProxy(
            Configuration(ProxyIp),
            false);

        using var provider = services.BuildServiceProvider();

        return provider
            .GetRequiredService<IOptions<ForwardedHeadersOptions>>()
            .Value;
    }

    private static DefaultHttpContext CreateContext(string peer)
    {
        var context = new DefaultHttpContext();

        context.Connection.RemoteIpAddress =
            IPAddress.Parse(peer);

        context.Request.Scheme = "http";

        context.Request.Host =
            new HostString("oryndiq.example.com");

        context.Request.Headers["X-Forwarded-For"] = ClientIp;
        context.Request.Headers["X-Forwarded-Proto"] = "https";

        return context;
    }

    private static void ApplyForwarders(
        HttpContext context,
        ForwardedHeadersOptions options)
    {
        var middleware = new ForwardedHeadersMiddleware(
            _ => Task.CompletedTask,
            NullLoggerFactory.Instance,
            Options.Create(options));

        middleware.ApplyForwarders(context);
    }
}
