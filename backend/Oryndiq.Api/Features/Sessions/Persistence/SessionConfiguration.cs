using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Oryndiq.Api.Features.Sessions.Entities;

namespace Oryndiq.Api.Features.Sessions.Persistence;

public sealed class SessionConfiguration
    : IEntityTypeConfiguration<Session>
{
    public void Configure(EntityTypeBuilder<Session> builder)
    {
        builder.ToTable("Sessions", table =>
        {
            table.HasCheckConstraint(
                "CK_Sessions_LastSeenAt",
                "\"LastSeenAt\" >= \"StartedAt\""
            );
        });

        builder.HasKey(session => session.Id);

        builder.HasAlternateKey(session => new
        {
            session.SiteId,
            session.Id
        });

        builder.HasIndex(session => new
        {
            session.SiteId,
            session.ClientSessionId
        }).IsUnique();

        builder.HasIndex(session => new
        {
            session.SiteId,
            session.StartedAt
        });

        builder.HasOne(session => session.Site)
            .WithMany()
            .HasForeignKey(session => session.SiteId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
