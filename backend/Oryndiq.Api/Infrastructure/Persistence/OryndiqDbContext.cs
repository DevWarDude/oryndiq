using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Oryndiq.Api.Features.Auth.Entities;
using Oryndiq.Api.Features.Sites.Entities;
using Oryndiq.Api.Features.Sessions.Entities;
using Oryndiq.Api.Features.Events.Entities;

namespace Oryndiq.Api.Infrastructure.Persistence;

public sealed class OryndiqDbContext(
    DbContextOptions<OryndiqDbContext> options
) : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<Site> Sites => Set<Site>();

    public DbSet<Session> Sessions => Set<Session>();

    public DbSet<Event> Events => Set<Event>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(
            typeof(OryndiqDbContext).Assembly
        );
    }
}
