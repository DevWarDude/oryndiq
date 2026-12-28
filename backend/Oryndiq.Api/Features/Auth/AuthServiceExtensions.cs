using Microsoft.AspNetCore.Identity;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Infrastructure.Persistence;
using Oryndiq.Api.Infrastructure.Email;

namespace Oryndiq.Api.Features.Auth;

public static class AuthServiceExtensions
{
    public static IServiceCollection AddOryndiqAuth(
        this IServiceCollection services,
        IWebHostEnvironment environment)
    {
        services.AddIdentity<ApplicationUser, IdentityRole<Guid>>(options =>
        {
            // User configuration
            options.User.RequireUniqueEmail = true;

            // Password configuration
            options.Password.RequiredLength = 15;
            options.Password.RequireDigit = false;
            options.Password.RequireLowercase = false;
            options.Password.RequireUppercase = false;
            options.Password.RequireNonAlphanumeric = false;

            // Account lockout
            options.Lockout.AllowedForNewUsers = true;
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.DefaultLockoutTimeSpan =
                TimeSpan.FromMinutes(15);

            // Email verification
            options.SignIn.RequireConfirmedEmail = true;
        })
        .AddEntityFrameworkStores<OryndiqDbContext>()
        .AddDefaultTokenProviders();

        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.Name = "Oryndiq.Auth";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Lax;

            options.Cookie.SecurePolicy = environment.IsDevelopment()
                ? CookieSecurePolicy.SameAsRequest
                : CookieSecurePolicy.Always;

            options.ExpireTimeSpan = TimeSpan.FromHours(8);
            options.SlidingExpiration = false;

            options.Events.OnRedirectToLogin = context =>
            {
                context.Response.StatusCode =
                    StatusCodes.Status401Unauthorized;

                return Task.CompletedTask;
            };

            options.Events.OnRedirectToAccessDenied = context =>
            {
                context.Response.StatusCode =
                    StatusCodes.Status403Forbidden;

                return Task.CompletedTask;
            };
        });

        services.AddAntiforgery(options =>
        {
            options.HeaderName = "X-CSRF-TOKEN";

            options.Cookie.Name = "Oryndiq.Csrf";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;

            options.Cookie.SecurePolicy = environment.IsDevelopment()
                ? CookieSecurePolicy.SameAsRequest
                : CookieSecurePolicy.Always;
        });

        services.AddAuthorization();
        if (environment.IsDevelopment())
        {
            services.AddScoped<
                ITransactionalEmailSender,
                MailpitEmailSender>();
        }
        else
        {
            services.AddProductionEmail();
        }

        return services;
    }
}
