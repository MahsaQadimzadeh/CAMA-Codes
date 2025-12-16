using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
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
    public DbSet<Owner> Owners => Set<Owner>();
    public DbSet<Jurisdiction> Jurisdictions => Set<Jurisdiction>();
    public DbSet<Sale> Sales => Set<Sale>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Parcel>(entity =>
        {
            entity.HasIndex(p => p.ParcelNumber).IsUnique();

            entity.HasOne(p => p.Owner)
                .WithMany(o => o.Parcels)
                .HasForeignKey(p => p.OwnerId);

            entity.HasOne(p => p.Jurisdiction)
                .WithMany(j => j.Parcels)
                .HasForeignKey(p => p.JurisdictionId);

            // Geometry in SRID 4326 (WGS84)
            entity.Property(p => p.Geometry)
                  .HasColumnType("geometry(Polygon,4326)");
        });

        modelBuilder.Entity<Assessment>(entity =>
        {
            entity.HasOne(a => a.Parcel)
                .WithMany(p => p.Assessments)
                .HasForeignKey(a => a.ParcelId);
        });

        modelBuilder.Entity<Sale>(entity =>
        {
            entity.HasOne(s => s.Parcel)
                .WithMany(p => p.Sales)
                .HasForeignKey(s => s.ParcelId);
        });
    }
}
