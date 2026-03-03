using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Data;

public class ParcelAssessmentDbContext : DbContext
{
    public ParcelAssessmentDbContext(DbContextOptions<ParcelAssessmentDbContext> options)
        : base(options)
    {
    }

    public DbSet<Parcel> Parcels => Set<Parcel>();
    public DbSet<Assessment> Assessments => Set<Assessment>();
    public DbSet<Sale> Sales => Set<Sale>();
    public DbSet<Owner> Owners => Set<Owner>();
    public DbSet<Jurisdiction> Jurisdictions => Set<Jurisdiction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ParcelNumber unique (prevents duplicates)
        modelBuilder.Entity<Parcel>()
            .HasIndex(p => p.ParcelNumber)
            .IsUnique();

        // Parcel -> Assessments
        modelBuilder.Entity<Parcel>()
            .HasMany(p => p.Assessments)
            .WithOne(a => a.Parcel!)
            .HasForeignKey(a => a.ParcelId)
            .OnDelete(DeleteBehavior.Cascade);

        // Parcel -> Sales
        modelBuilder.Entity<Parcel>()
            .HasMany(p => p.Sales)
            .WithOne(s => s.Parcel!)
            .HasForeignKey(s => s.ParcelId)
            .OnDelete(DeleteBehavior.Cascade);

        // Owner -> Parcels (optional)
        modelBuilder.Entity<Owner>()
            .HasMany(o => o.Parcels)
            .WithOne(p => p.Owner!)
            .HasForeignKey(p => p.OwnerId)
            .OnDelete(DeleteBehavior.SetNull);

        // Jurisdiction -> Parcels (optional)
        modelBuilder.Entity<Jurisdiction>()
            .HasMany(j => j.Parcels)
            .WithOne(p => p.Jurisdiction!)
            .HasForeignKey(p => p.JurisdictionId)
            .OnDelete(DeleteBehavior.SetNull);

        // GIS-friendly precision (keep this)
        modelBuilder.Entity<Parcel>()
            .Property(p => p.Latitude)
            .HasColumnType("double precision");

        modelBuilder.Entity<Parcel>()
            .Property(p => p.Longitude)
            .HasColumnType("double precision");

        // Simple max lengths (optional but nice)
        modelBuilder.Entity<Parcel>().Property(p => p.ParcelNumber).HasMaxLength(64);
        modelBuilder.Entity<Parcel>().Property(p => p.SiteAddress).HasMaxLength(256);
        modelBuilder.Entity<Owner>().Property(o => o.Name).HasMaxLength(256);
        modelBuilder.Entity<Jurisdiction>().Property(j => j.Name).HasMaxLength(128);
        modelBuilder.Entity<Jurisdiction>().Property(j => j.Code).HasMaxLength(16);
    }
}
