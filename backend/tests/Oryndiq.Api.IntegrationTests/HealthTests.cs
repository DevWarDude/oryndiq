using System.Net;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class HealthTests
{
    [Fact]
    public async Task Api_ShouldBeHealthy_AndProtectPrivateEndpoints()
    {
        // Arrange
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        using var client = environment.Factory.CreateClient();

        // Act
        using var healthResponse =
            await client.GetAsync("/health");

        using var readinessResponse =
            await client.GetAsync("/health/ready");

        using var authResponse =
            await client.GetAsync("/api/auth/me");

        using var debugResponse =
            await client.GetAsync("/debug/exception");

        // Assert
        Assert.Equal(
            HttpStatusCode.OK,
            healthResponse.StatusCode);

        Assert.Equal(
            HttpStatusCode.OK,
            readinessResponse.StatusCode);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            authResponse.StatusCode);

        Assert.Equal(
            HttpStatusCode.NotFound,
            debugResponse.StatusCode);
    }
}
