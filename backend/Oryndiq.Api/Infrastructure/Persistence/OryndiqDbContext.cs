using Microsoft.EntityFrameworkCore;

namespace Oryndiq.Api.Infrastructure.Persistence;

public sealed class OryndiqDbContext(
    DbContextOptions<OryndiqDbContext> options
) : DbContext(options)
{
}
