using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Sites.Dtos;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class SiteManagementTests
{
    private const string Password =
        "Oryndiq integration test passphrase";

    [Fact]
    public async Task Sites_ShouldEnforceOwnership_AndSupportLifecycle()
    {
        // Arrange
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        const string emailA = "customer-a@example.test";
        const string emailB = "customer-b@example.test";

        await CreateUserAsync(factory, emailA);
        await CreateUserAsync(factory, emailB);

        using var clientA = CreateClient(factory);
        using var clientB = CreateClient(factory);
        using var anonymousClient = CreateClient(factory);

        var csrfA = await LoginAsync(clientA, emailA);
        var csrfB = await LoginAsync(clientB, emailB);

        // 1. Anonymous users cannot retrieve websites
        using var unauthorized = await anonymousClient
            .GetAsync("/api/sites");

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unauthorized.StatusCode);

        // 2. Create a website for each customer
        var siteA = await CreateSiteAsync(
            clientA,
            csrfA,
            "Customer A Portfolio",
            "portfolio.example.com");

        var siteB = await CreateSiteAsync(
            clientB,
            csrfB,
            "Customer B Portfolio",
            "portfolio.example.com");

        Assert.NotEqual(siteA.Id, siteB.Id);

        Assert.NotEqual(
            siteA.PublicTrackingId,
            siteB.PublicTrackingId);

        Assert.True(siteA.IsActive);
        Assert.True(siteB.IsActive);

        // 3. Customer A must only see their own website
        var sitesA = Assert.IsType<SiteResponse[]>(
            await clientA.GetFromJsonAsync<SiteResponse[]>(
                "/api/sites"));

        Assert.Equal(siteA.Id, Assert.Single(sitesA).Id);

        // 4. Customer B must only see their own website
        var sitesB = Assert.IsType<SiteResponse[]>(
            await clientB.GetFromJsonAsync<SiteResponse[]>(
                "/api/sites"));

        Assert.Equal(siteB.Id, Assert.Single(sitesB).Id);

        // 5. Reject duplicate domains for the same customer
        using var duplicate = await SendAsync(
            clientA,
            HttpMethod.Post,
            "/api/sites",
            new
            {
                name = "Duplicate Website",
                domain = " PORTFOLIO.EXAMPLE.COM "
            },
            csrfA);

        Assert.Equal(
            HttpStatusCode.Conflict,
            duplicate.StatusCode);

        // 6. Customer B cannot retrieve Customer A's website
        using var unauthorizedRead = await clientB
            .GetAsync($"/api/sites/{siteA.Id}");

        Assert.Equal(
            HttpStatusCode.NotFound,
            unauthorizedRead.StatusCode);

        // 7. Customer B cannot update Customer A's website
        using var unauthorizedUpdate = await SendAsync(
            clientB,
            HttpMethod.Patch,
            $"/api/sites/{siteA.Id}",
            new { name = "Unauthorized Update" },
            csrfB);

        Assert.Equal(
            HttpStatusCode.NotFound,
            unauthorizedUpdate.StatusCode);

        // 8. Customer B cannot deactivate Customer A's website
        using var unauthorizedDelete = await SendAsync(
            clientB,
            HttpMethod.Delete,
            $"/api/sites/{siteA.Id}",
            null,
            csrfB);

        Assert.Equal(
            HttpStatusCode.NotFound,
            unauthorizedDelete.StatusCode);

        // 9. Confirm Customer A's website remains unchanged
        var unchanged = await GetSiteAsync(
            clientA,
            siteA.Id);

        Assert.Equal(siteA, unchanged);

        // 10. Customer A can update their own website
        using var update = await SendAsync(
            clientA,
            HttpMethod.Patch,
            $"/api/sites/{siteA.Id}",
            new { name = "Updated Portfolio" },
            csrfA);

        Assert.Equal(HttpStatusCode.OK, update.StatusCode);

        var updated = Assert.IsType<SiteResponse>(
            await update.Content.ReadFromJsonAsync<SiteResponse>());

        Assert.Equal("Updated Portfolio", updated.Name);
        Assert.Equal(siteA.Domain, updated.Domain);

        Assert.Equal(
            siteA.PublicTrackingId,
            updated.PublicTrackingId);

        // 11. Updating without CSRF must fail
        using var missingCsrf = await SendAsync(
            clientA,
            HttpMethod.Patch,
            $"/api/sites/{siteA.Id}",
            new { name = "Invalid Update" });

        Assert.Equal(
            HttpStatusCode.BadRequest,
            missingCsrf.StatusCode);

        // 12. Customer A can deactivate their own website
        using var deactivate = await SendAsync(
            clientA,
            HttpMethod.Delete,
            $"/api/sites/{siteA.Id}",
            null,
            csrfA);

        Assert.Equal(
            HttpStatusCode.NoContent,
            deactivate.StatusCode);

        var inactive = await GetSiteAsync(
            clientA,
            siteA.Id);

        Assert.False(inactive.IsActive);
        Assert.Equal("Updated Portfolio", inactive.Name);

        // 13. Repeated deactivation remains successful
        using var repeatedDelete = await SendAsync(
            clientA,
            HttpMethod.Delete,
            $"/api/sites/{siteA.Id}",
            null,
            csrfA);

        Assert.Equal(
            HttpStatusCode.NoContent,
            repeatedDelete.StatusCode);

        // 14. Customer A can reactivate their website
        using var reactivate = await SendAsync(
            clientA,
            HttpMethod.Patch,
            $"/api/sites/{siteA.Id}",
            new { isActive = true },
            csrfA);

        Assert.Equal(
            HttpStatusCode.OK,
            reactivate.StatusCode);

        var reactivated = await GetSiteAsync(
            clientA,
            siteA.Id);

        Assert.True(reactivated.IsActive);

        Assert.Equal(
            siteA.PublicTrackingId,
            reactivated.PublicTrackingId);

        Assert.Equal(updated, reactivated);

        // 15. Customer B's website remains unaffected
        var unaffected = await GetSiteAsync(
            clientB,
            siteB.Id);

        Assert.Equal(siteB, unaffected);
    }

    private static async Task CreateUserAsync(
        OryndiqTestFactory factory,
        string email)
    {
        await using var scope =
            factory.Services.CreateAsyncScope();

        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<ApplicationUser>>();

        var user = new ApplicationUser
        {
            Id = Guid.CreateVersion7(),
            UserName = email,
            Email = email,
            EmailConfirmed = true
        };

        var result = await userManager.CreateAsync(
            user,
            Password);

        Assert.True(
            result.Succeeded,
            string.Join(
                "; ",
                result.Errors.Select(error => error.Description)));
    }

    private static HttpClient CreateClient(
        OryndiqTestFactory factory)
    {
        return factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            });
    }

    private static async Task<string> LoginAsync(
        HttpClient client,
        string email)
    {
        var csrfToken = await GetCsrfTokenAsync(client);

        using var login = await SendAsync(
            client,
            HttpMethod.Post,
            "/api/auth/login",
            new
            {
                email,
                password = Password
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            login.StatusCode);

        return await GetCsrfTokenAsync(client);
    }

    private static async Task<string> GetCsrfTokenAsync(
        HttpClient client)
    {
        using var response =
            await client.GetAsync("/api/auth/csrf");

        Assert.Equal(
            HttpStatusCode.OK,
            response.StatusCode);

        using var json = JsonDocument.Parse(
            await response.Content.ReadAsStringAsync());

        return json.RootElement
            .GetProperty("token")
            .GetString()
            ?? throw new InvalidOperationException(
                "CSRF token was not returned.");
    }

    private static async Task<SiteResponse> CreateSiteAsync(
        HttpClient client,
        string csrfToken,
        string name,
        string domain)
    {
        using var response = await SendAsync(
            client,
            HttpMethod.Post,
            "/api/sites",
            new { name, domain },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.Created,
            response.StatusCode);

        return Assert.IsType<SiteResponse>(
            await response.Content.ReadFromJsonAsync<SiteResponse>());
    }

    private static async Task<SiteResponse> GetSiteAsync(
        HttpClient client,
        Guid id)
    {
        using var response =
            await client.GetAsync($"/api/sites/{id}");

        Assert.Equal(
            HttpStatusCode.OK,
            response.StatusCode);

        return Assert.IsType<SiteResponse>(
            await response.Content.ReadFromJsonAsync<SiteResponse>());
    }

    private static async Task<HttpResponseMessage> SendAsync(
        HttpClient client,
        HttpMethod method,
        string path,
        object? body,
        string? csrfToken = null)
    {
        using var request = new HttpRequestMessage(
            method,
            path);

        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        if (csrfToken is not null)
        {
            request.Headers.Add(
                "X-CSRF-TOKEN",
                csrfToken);
        }

        return await client.SendAsync(request);
    }
}
