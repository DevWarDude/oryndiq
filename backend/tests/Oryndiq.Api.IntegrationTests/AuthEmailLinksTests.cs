using Oryndiq.Api.Features.Auth.Services;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class AuthEmailLinksTests
{
    [Fact]
    public void ProductionLinks_UseTrustedOriginAndFragment()
    {
        var links = new AuthEmailLinks(
            "https://app.example.test",
            false);

        var userId = Guid.NewGuid();

        var verification = new Uri(
            links.Verification(userId, "test-token"));

        var reset = new Uri(
            links.PasswordReset(userId, "test-token"));

        Assert.Equal("https", verification.Scheme);
        Assert.Equal("app.example.test", verification.Host);
        Assert.Equal("/verify-email", verification.AbsolutePath);
        Assert.Equal("/reset-password", reset.AbsolutePath);

        Assert.Empty(verification.Query);
        Assert.Empty(reset.Query);

        Assert.Equal(
            $"#userId={userId:D}&token=test-token",
            verification.Fragment);

        Assert.Equal(verification.Fragment, reset.Fragment);
    }

    [Fact]
    public void DevelopmentLinks_DefaultToLocalhost()
    {
        var links = new AuthEmailLinks(null, true);

        var link = new Uri(
            links.Verification(Guid.NewGuid(), "test-token"));

        Assert.Equal(
            "http://localhost:3000",
            link.GetLeftPart(UriPartial.Authority));

    }

    [Theory]
    [InlineData(null)]
    [InlineData("http://example.test")]
    [InlineData("https://localhost:3000")]
    [InlineData("https://example.test/path")]
    [InlineData("https://user@example.test")]
    [InlineData("https://example.test?value=1")]
    [InlineData("https://example.test#fragment")]
    public void InvalidProductionOrigins_AreRejected(
        string? origin)
    {
        Assert.Throws<InvalidOperationException>(
            () => new AuthEmailLinks(origin, false));
    }
}
