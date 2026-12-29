using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.IntegrationTests.Infrastructure;
using Xunit;

namespace Oryndiq.Api.IntegrationTests;

public sealed class AuthFlowTests
{
    [Fact]
    public async Task User_ShouldRegister_Verify_Login_AndLogout()
    {
        // Arrange
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var emailSender = factory.Services
            .GetRequiredService<FakeEmailSender>();

        using var client = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            });

        const string email = "integration@example.test";
        const string password = "Oryndiq integration test passphrase";

        var credentials = new { email, password };

        var csrfToken = await GetCsrfTokenAsync(client);

        // 1. Registration without CSRF must fail
        using var missingCsrf = await PostAsync(
            client,
            "/api/auth/register",
            credentials);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            missingCsrf.StatusCode);

        Assert.Empty(emailSender.Messages);

        // 2. Register a new account
        using var registration = await PostAsync(
            client,
            "/api/auth/register",
            credentials,
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            registration.StatusCode);

        // 3. Verify that an email was generated
        var verificationEmail = Assert.Single(
            emailSender.Messages);

        Assert.Equal(email, verificationEmail.Recipient);

        Assert.Equal(
            "Verify your Oryndiq account",
            verificationEmail.Subject);

        var (userId, verificationToken) = ReadEmailLink(
            verificationEmail.Body,
            "Verify email:",
            "/verify-email");

        // 4. Duplicate registration must not create
        // another verification email
        using var duplicate = await PostAsync(
            client,
            "/api/auth/register",
            credentials,
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            duplicate.StatusCode);

        Assert.Equal(
            await registration.Content.ReadAsStringAsync(),
            await duplicate.Content.ReadAsStringAsync());

        Assert.Single(emailSender.Messages);

        // 5. Unverified users cannot log in
        using var unverifiedLogin = await PostAsync(
            client,
            "/api/auth/login",
            credentials,
            csrfToken);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            unverifiedLogin.StatusCode);

        // 6. Invalid verification token must fail
        using var invalidVerification = await PostAsync(
            client,
            "/api/auth/confirm-email",
            new
            {
                userId,
                token = "invalid-token"
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalidVerification.StatusCode);

        // 7. Confirm the email address
        using var confirmation = await PostAsync(
            client,
            "/api/auth/confirm-email",
            new
            {
                userId,
                token = verificationToken
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            confirmation.StatusCode);

        // 8. Verify the actual database state
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            var user = await db.Users
                .AsNoTracking()
                .SingleAsync(u => u.Id == userId);

            Assert.True(user.EmailConfirmed);
            Assert.Equal(email, user.Email);
            Assert.False(
                string.IsNullOrWhiteSpace(user.PasswordHash));

            Assert.NotEqual(password, user.PasswordHash);
            Assert.Equal(1, await db.Users.CountAsync());
        }

        // 9. Incorrect password must fail
        using var incorrectLogin = await PostAsync(
            client,
            "/api/auth/login",
            new
            {
                email,
                password = "incorrect-password"
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            incorrectLogin.StatusCode);

        // 10. Log in successfully
        using var login = await PostAsync(
            client,
            "/api/auth/login",
            credentials,
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            login.StatusCode);

        // 11. Access a protected endpoint
        using var me = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, me.StatusCode);

        using var meBody = JsonDocument.Parse(
            await me.Content.ReadAsStringAsync());

        Assert.Equal(
            userId,
            meBody.RootElement.GetProperty("id").GetGuid());

        // 12. Logout without CSRF must fail
        using var invalidLogout = await PostAsync(
            client,
            "/api/auth/logout",
            null);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalidLogout.StatusCode);

        // 13. Obtain a fresh authenticated CSRF token
        csrfToken = await GetCsrfTokenAsync(client);

        // 14. Log out successfully
        using var logout = await PostAsync(
            client,
            "/api/auth/logout",
            null,
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            logout.StatusCode);

        // 15. Protected endpoint must reject the client
        using var afterLogout =
            await client.GetAsync("/api/auth/me");

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            afterLogout.StatusCode);
    }

    [Fact]
    public async Task User_ShouldResetPassword_AndRejectUsedToken()
    {
        // Arrange
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var emailSender = factory.Services
            .GetRequiredService<FakeEmailSender>();

        using var client = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            });

        const string email = "recovery@example.test";
        const string password = "Oryndiq original test passphrase";
        const string newPassword = "Oryndiq updated test passphrase";

        var csrfToken = await GetCsrfTokenAsync(client);

        // 1. Register an account
        using var registration = await PostAsync(
            client,
            "/api/auth/register",
            new { email, password },
            csrfToken);

        Assert.Equal(HttpStatusCode.OK, registration.StatusCode);

        var verificationEmail = Assert.Single(emailSender.Messages);

        var (userId, verificationToken) = ReadEmailLink(
            verificationEmail.Body,
            "Verify email:",
            "/verify-email");

        // 2. Unverified accounts cannot receive reset emails
        using var unverifiedRecovery = await PostAsync(
            client,
            "/api/auth/forgot-password",
            new { email },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            unverifiedRecovery.StatusCode);

        Assert.Single(emailSender.Messages);

        // 3. Verify the account
        using var confirmation = await PostAsync(
            client,
            "/api/auth/confirm-email",
            new
            {
                userId,
                token = verificationToken
            },
            csrfToken);

        Assert.Equal(HttpStatusCode.OK, confirmation.StatusCode);

        // 4. Nonexistent accounts receive the same response
        using var nonexistentRecovery = await PostAsync(
            client,
            "/api/auth/forgot-password",
            new { email = "nonexistent@example.test" },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            nonexistentRecovery.StatusCode);

        Assert.Single(emailSender.Messages);

        // 5. Request password recovery
        using var recovery = await PostAsync(
            client,
            "/api/auth/forgot-password",
            new { email },
            csrfToken);

        Assert.Equal(HttpStatusCode.OK, recovery.StatusCode);

        var recoveryBody = await recovery.Content.ReadAsStringAsync();

        Assert.Equal(
            recoveryBody,
            await nonexistentRecovery.Content.ReadAsStringAsync());

        Assert.Equal(
            recoveryBody,
            await unverifiedRecovery.Content.ReadAsStringAsync());

        // 6. Extract the password reset token
        var resetEmail = Assert.Single(
        emailSender.Messages,
        message => message.Subject == "Reset your Oryndiq password");

        Assert.Equal(email, resetEmail.Recipient);
        Assert.Equal(2, emailSender.Messages.Count);

        var (resetUserId, resetToken) = ReadEmailLink(
            resetEmail.Body,
            "Reset password:",
            "/reset-password");

        Assert.Equal(userId, resetUserId);

        // 7. Reject an invalid reset token
        using var invalidReset = await PostAsync(
            client,
            "/api/auth/reset-password",
            new
            {
                userId,
                token = "invalid-token",
                newPassword
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            invalidReset.StatusCode);

        // 8. Successfully reset the password
        using var reset = await PostAsync(
            client,
            "/api/auth/reset-password",
            new
            {
                userId,
                token = resetToken,
                newPassword
            },
            csrfToken);

        Assert.Equal(HttpStatusCode.OK, reset.StatusCode);

        // 9. Attempt to reuse the consumed reset token
        using var reusedToken = await PostAsync(
            client,
            "/api/auth/reset-password",
            new
            {
                userId,
                token = resetToken,
                newPassword = "Another Oryndiq test passphrase"
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            reusedToken.StatusCode);

        // 10. The old password must no longer work
        using var oldPasswordLogin = await PostAsync(
            client,
            "/api/auth/login",
            new { email, password },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            oldPasswordLogin.StatusCode);

        // 11. The new password must work
        using var newPasswordLogin = await PostAsync(
            client,
            "/api/auth/login",
            new
            {
                email,
                password = newPassword
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            newPasswordLogin.StatusCode);

        // 12. Verify authenticated access
        using var me = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, me.StatusCode);

        using var meBody = JsonDocument.Parse(
            await me.Content.ReadAsStringAsync());

        Assert.Equal(
            userId,
            meBody.RootElement.GetProperty("id").GetGuid());
    }


    [Fact]
    public async Task Auth_ShouldEnforceSecurityProtections()
    {
        // Arrange
        await using var environment =
            await IntegrationTestEnvironment.CreateAsync();

        var factory = environment.Factory;

        var emailSender = factory.Services
            .GetRequiredService<FakeEmailSender>();

        using var client = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            });

        const string email = "security@example.test";
        const string password = "Oryndiq security test passphrase";

        var csrfToken = await GetCsrfTokenAsync(client);

        // 1. Register a test account
        using var registration = await PostAsync(
            client,
            "/api/auth/register",
            new { email, password },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            registration.StatusCode);

        var verificationEmail = Assert.Single(
            emailSender.Messages);

        var (userId, verificationToken) = ReadEmailLink(
            verificationEmail.Body,
            "Verify email:",
            "/verify-email");

        // 2. Verify the account
        using var confirmation = await PostAsync(
            client,
            "/api/auth/confirm-email",
            new
            {
                userId,
                token = verificationToken
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.OK,
            confirmation.StatusCode);

        // 3. Submit five incorrect passwords
        for (var attempt = 1; attempt <= 5; attempt++)
        {
            using var response = await PostAsync(
                client,
                "/api/auth/login",
                new
                {
                    email,
                    password = "incorrect-password"
                },
                csrfToken);

            Assert.Equal(
                HttpStatusCode.Unauthorized,
                response.StatusCode);
        }

        // 4. Verify the account is locked in PostgreSQL
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider
                .GetRequiredService<OryndiqDbContext>();

            var user = await db.Users
                .AsNoTracking()
                .SingleAsync(u => u.Id == userId);

            Assert.True(user.LockoutEnabled);

            Assert.True(
                user.LockoutEnd is { } lockoutEnd
                && lockoutEnd > DateTimeOffset.UtcNow);

            Assert.Equal(0, user.AccessFailedCount);
        }

        // 5. Correct password must fail during lockout
        using var lockedLogin = await PostAsync(
            client,
            "/api/auth/login",
            new { email, password },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            lockedLogin.StatusCode);

        // 6. Consume the remaining four login requests
        for (var attempt = 7; attempt <= 10; attempt++)
        {
            using var response = await PostAsync(
                client,
                "/api/auth/login",
                new
                {
                    email = "nonexistent@example.test",
                    password = "incorrect-password"
                },
                csrfToken);

            Assert.Equal(
                HttpStatusCode.Unauthorized,
                response.StatusCode);
        }

        // 7. The eleventh login request must be rate limited
        using var limitedLogin = await PostAsync(
            client,
            "/api/auth/login",
            new
            {
                email = "nonexistent@example.test",
                password = "incorrect-password"
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.TooManyRequests,
            limitedLogin.StatusCode);

        // 8. Verify the shared email rate limiting policy
        // Registration already consumed one request.
        for (var attempt = 2; attempt <= 5; attempt++)
        {
            var endpoint = attempt % 2 == 0
                ? "/api/auth/forgot-password"
                : "/api/auth/resend-verification";

            using var response = await PostAsync(
                client,
                endpoint,
                new
                {
                    email = "nonexistent@example.test"
                },
                csrfToken);

            Assert.Equal(
                HttpStatusCode.OK,
                response.StatusCode);
        }

        // 9. The sixth email-related request must fail
        using var limitedEmail = await PostAsync(
            client,
            "/api/auth/forgot-password",
            new
            {
                email = "nonexistent@example.test"
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.TooManyRequests,
            limitedEmail.StatusCode);

        Assert.Single(emailSender.Messages);

        // 10. Malformed GUID must return a safe error
        using var malformedRequest = await PostAsync(
            client,
            "/api/auth/confirm-email",
            new
            {
                userId = "1",
                token = "invalid-token"
            },
            csrfToken);

        Assert.Equal(
            HttpStatusCode.BadRequest,
            malformedRequest.StatusCode);

        Assert.Equal(
            "application/problem+json",
            malformedRequest.Content.Headers.ContentType?.MediaType);

        using var problem = JsonDocument.Parse(
            await malformedRequest.Content.ReadAsStringAsync());

        Assert.Equal(
            400,
            problem.RootElement.GetProperty("status").GetInt32());

        Assert.Equal(
            "The request could not be processed.",
            problem.RootElement.GetProperty("detail").GetString());

        Assert.False(string.IsNullOrWhiteSpace(
            problem.RootElement.GetProperty("traceId").GetString()));

        // 11. Client must still be unauthenticated
        using var me = await client.GetAsync("/api/auth/me");

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            me.StatusCode);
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

    private static async Task<HttpResponseMessage> PostAsync(
        HttpClient client,
        string path,
        object? body,
        string? csrfToken = null)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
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

    private static (Guid UserId, string Token) ReadEmailLink(
        string body,
        string prefix,
        string expectedPath)
    {
        Assert.DoesNotContain("User ID:", body);
        Assert.DoesNotContain("Verification token:", body);
        Assert.DoesNotContain("Password reset token:", body);

        var link = new Uri(ReadEmailValue(body, prefix));

        Assert.Equal(
            "http://localhost:3000",
            link.GetLeftPart(UriPartial.Authority));

        Assert.Equal(expectedPath, link.AbsolutePath);
        Assert.Empty(link.Query);
        Assert.StartsWith("#", link.Fragment);

        var values = Microsoft.AspNetCore.WebUtilities
            .QueryHelpers.ParseQuery(link.Fragment[1..]);

        Assert.Equal(2, values.Count);
        Assert.Single(values["userId"]);
        Assert.Single(values["token"]);

        var userId = Guid.Parse(values["userId"].ToString());
        var token = values["token"].ToString();

        Assert.False(string.IsNullOrWhiteSpace(token));

        return (userId, token);
    }

    private static string ReadEmailValue(
        string body,
        string prefix)
    {
        var line = body
            .Split('\n', StringSplitOptions.TrimEntries)
            .Single(value => value.StartsWith(
                prefix,
                StringComparison.Ordinal));

        return line[prefix.Length..].Trim();
    }
}
