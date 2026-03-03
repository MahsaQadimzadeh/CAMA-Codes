// backend/ParcelAssessmentService/Data/ParcelAssessmentDbContext.cs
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

        // -----------------------------
        // Parcel
        // -----------------------------
        modelBuilder.Entity<Parcel>(e =>
        {
            e.HasKey(p => p.Id);

            e.Property(p => p.ParcelNumber)
                .IsRequired()
                .HasMaxLength(64);

            e.Property(p => p.SiteAddress)
                .IsRequired()
                .HasMaxLength(256);

            // Your model uses decimal for area, store with a sensible precision
            e.Property(p => p.LandAreaSqFt)
                .HasPrecision(18, 2);

            // Lat/Lon typical
            e.Property(p => p.Latitude)
                .HasPrecision(9, 6);

            e.Property(p => p.Longitude)
                .HasPrecision(9, 6);

            // Helpful indexes
            e.HasIndex(p => p.ParcelNumber);
            e.HasIndex(p => p.SiteAddress);
            e.HasIndex(p => p.OwnerId);
            e.HasIndex(p => p.JurisdictionId);
        });

        // -----------------------------
        // Assessment
        // -----------------------------
        modelBuilder.Entity<Assessment>(e =>
        {
            e.HasKey(a => a.Id);

            e.Property(a => a.TaxYear).IsRequired();

            e.Property(a => a.LandValue)
                .IsRequired()
                .HasPrecision(18, 2);

            e.Property(a => a.BuildingValue)
                .IsRequired()
                .HasPrecision(18, 2);

            e.Property(a => a.MarketValueEstimate)
                .HasPrecision(18, 2);

            e.Property(a => a.CreatedAt)
                .IsRequired();

            // Indexes for common queries (latest assessment per parcel)
            e.HasIndex(a => a.ParcelId);
            e.HasIndex(a => new { a.ParcelId, a.CreatedAt });
            e.HasIndex(a => new { a.ParcelId, a.TaxYear });
        });

        // -----------------------------
        // Sale
        // -----------------------------
        modelBuilder.Entity<Sale>(e =>
        {
            e.HasKey(s => s.Id);

            e.Property(s => s.SaleDate)
                .IsRequired();

            e.Property(s => s.SalePrice)
                .IsRequired()
                .HasPrecision(18, 2);

            e.HasIndex(s => s.ParcelId);
            e.HasIndex(s => new { s.ParcelId, s.SaleDate });
        });

        // -----------------------------
        // Owner
        // -----------------------------
        modelBuilder.Entity<Owner>(e =>
        {
            e.HasKey(o => o.Id);

            e.Property(o => o.Name)
                .IsRequired()
                .HasMaxLength(256);

            e.Property(o => o.MailingAddress)
                .HasMaxLength(256);

            e.HasIndex(o => o.Name);
        });

        // -----------------------------
        // Jurisdiction
        // -----------------------------
        modelBuilder.Entity<Jurisdiction>(e =>
        {
            e.HasKey(j => j.Id);

            e.Property(j => j.Name)
                .IsRequired()
                .HasMaxLength(128);

            e.Property(j => j.Code)
                .HasMaxLength(16);

            e.HasIndex(j => j.Name);

            // Optional but nice: unique code when present
            // If you don't want uniqueness, delete this.
            e.HasIndex(j => j.Code)
                .IsUnique()
                .HasFilter("\"Code\" IS NOT NULL");
        });

        // -----------------------------
        // Relationships
        // -----------------------------

        // Parcel -> Assessments (1-many)
        modelBuilder.Entity<Parcel>()
            .HasMany(p => p.Assessments)
            .WithOne(a => a.Parcel!)
            .HasForeignKey(a => a.ParcelId)
            .OnDelete(DeleteBehavior.Cascade);

        // Parcel -> Sales (1-many)
        modelBuilder.Entity<Parcel>()
            .HasMany(p => p.Sales)
            .WithOne(s => s.Parcel!)
            .HasForeignKey(s => s.ParcelId)
            .OnDelete(DeleteBehavior.Cascade);

        // Owner -> Parcels (1-many, optional)
        modelBuilder.Entity<Owner>()
            .HasMany(o => o.Parcels)
            .WithOne(p => p.Owner!)
            .HasForeignKey(p => p.OwnerId)
            .OnDelete(DeleteBehavior.SetNull);

        // Jurisdiction -> Parcels (1-many, optional)
        modelBuilder.Entity<Jurisdiction>()
            .HasMany(j => j.Parcels)
            .WithOne(p => p.Jurisdiction!)
            .HasForeignKey(p => p.JurisdictionId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}


////////////////////////////////////////////////////////////////////
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Models;

// namespace ParcelAssessmentService.Data;

// public class ParcelAssessmentDbContext : DbContext
// {
//     public ParcelAssessmentDbContext(DbContextOptions<ParcelAssessmentDbContext> options)
//         : base(options)
//     {
//     }

//     public DbSet<Parcel> Parcels => Set<Parcel>();
//     public DbSet<Assessment> Assessments => Set<Assessment>();
//     public DbSet<Sale> Sales => Set<Sale>();
//     public DbSet<Owner> Owners => Set<Owner>();
//     public DbSet<Jurisdiction> Jurisdictions => Set<Jurisdiction>();

//     protected override void OnModelCreating(ModelBuilder modelBuilder)
//     {
//         base.OnModelCreating(modelBuilder);

//         // Parcel -> Assessments (1-many)
//         modelBuilder.Entity<Parcel>()
//             .HasMany(p => p.Assessments)
//             .WithOne(a => a.Parcel!)
//             .HasForeignKey(a => a.ParcelId)
//             .OnDelete(DeleteBehavior.Cascade);

//         // Parcel -> Sales (1-many)
//         modelBuilder.Entity<Parcel>()
//             .HasMany(p => p.Sales)
//             .WithOne(s => s.Parcel!)
//             .HasForeignKey(s => s.ParcelId)
//             .OnDelete(DeleteBehavior.Cascade);

//         // Owner -> Parcels (1-many, optional)
//         modelBuilder.Entity<Owner>()
//             .HasMany(o => o.Parcels)
//             .WithOne(p => p.Owner!)
//             .HasForeignKey(p => p.OwnerId)
//             .OnDelete(DeleteBehavior.SetNull);

//         // Jurisdiction -> Parcels (1-many, optional)
//         modelBuilder.Entity<Jurisdiction>()
//             .HasMany(j => j.Parcels)
//             .WithOne(p => p.Jurisdiction!)
//             .HasForeignKey(p => p.JurisdictionId)
//             .OnDelete(DeleteBehavior.SetNull);

//         // Helpful index
//         modelBuilder.Entity<Parcel>()
//             .HasIndex(p => p.ParcelNumber);
//     }
// }
