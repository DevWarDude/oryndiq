using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Oryndiq.Api.Features.Sites.Entities;

namespace Oryndiq.Api.Features.Sites.Persistence;

public sealed class SiteConfiguration
    : IEntityTypeConfiguration<Site>
{
    public void Configure(EntityTypeBuilder<Site> builder)
    {
        builder.ToTable("Sites");

        builder.HasKey(site => site.Id);

        builder.Property(site => site.Name)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(site => site.Domain)
            .IsRequired()
            .HasMaxLength(253);

        builder.HasIndex(site => site.PublicTrackingId)
            .IsUnique();

        builder.HasIndex(site => new
        {
            site.OwnerId,
            site.Domain
        }).IsUnique();

        builder.HasOne(site => site.Owner)
            .WithMany()
            .HasForeignKey(site => site.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
