using Microsoft.AspNetCore.Antiforgery;

namespace Oryndiq.Api.Features.Auth.Security;

public sealed class CsrfProtectionFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(
        EndpointFilterInvocationContext context,
        EndpointFilterDelegate next)
    {
        var httpContext = context.HttpContext;

        var antiforgery = httpContext.RequestServices
            .GetRequiredService<IAntiforgery>();

        try
        {
            await antiforgery.ValidateRequestAsync(httpContext);
        }
        catch (AntiforgeryValidationException)
        {
            return Results.BadRequest(new
            {
                Message = "Invalid or missing CSRF token."
            });
        }

        return await next(context);
    }
}
