using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Oryndiq.Api.Features.Events.Entities;

namespace Oryndiq.Api.Features.Events.Persistence;

public sealed class EventConfiguration
    : IEntityTypeConfiguration<Event>
{
    public void Configure(EntityTypeBuilder<Event> builder)
    {
        builder.ToTable("Events", table =>
        {
            table.HasCheckConstraint(
                "CK_Events_EventType",
                "\"EventType\" IN ('pageview', 'custom')"
            );

            table.HasCheckConstraint(
                "CK_Events_EventName",
                """
                ("EventType" = 'pageview' AND "EventName" IS NULL)
                OR
                ("EventType" = 'custom' AND "EventName" IS NOT NULL
                    AND length(trim("EventName")) > 0)
                """
            );
        });

        builder.HasKey(evt => evt.Id);

        builder.Property(evt => evt.EventType)
            .IsRequired()
            .HasMaxLength(32);

        builder.Property(evt => evt.EventName)
            .HasMaxLength(100);

        builder.Property(evt => evt.Path)
            .IsRequired()
            .HasMaxLength(2048);

        builder.Property(evt => evt.Referrer)
            .HasMaxLength(253);

        builder.Property(evt => evt.Properties)
            .HasColumnType("jsonb");

        builder.HasIndex(evt => new
        {
            evt.SiteId,
            evt.ClientEventId
        }).IsUnique();

        builder.HasIndex(evt => new
        {
            evt.SiteId,
            evt.OccurredAt
        });

        builder.HasOne(evt => evt.Session)
            .WithMany()
            .HasForeignKey(evt => new
            {
                evt.SiteId,
                evt.SessionId
            })
            .HasPrincipalKey(session => new
            {
                session.SiteId,
                session.Id
            })
            .OnDelete(DeleteBehavior.Restrict);
    }
}
