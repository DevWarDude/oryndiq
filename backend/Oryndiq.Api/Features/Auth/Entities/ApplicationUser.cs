using Microsoft.AspNetCore.Identity;

namespace Oryndiq.Api.Features.Auth.Entities;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public DateTimeOffset CreatedAt { get; set; }
        = DateTimeOffset.UtcNow;
}
