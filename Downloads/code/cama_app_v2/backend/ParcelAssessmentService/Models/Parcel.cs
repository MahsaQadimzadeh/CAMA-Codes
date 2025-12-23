using System.ComponentModel.DataAnnotations;
using NetTopologySuite.Geometries;

namespace ParcelAssessmentService.Models;

public class Parcel
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(64)]
    public string ParcelNumber { get; set; } = string.Empty;

    [Required]
    [MaxLength(256)]
    public string SiteAddress { get; set; } = string.Empty;

    public decimal LandAreaSqFt { get; set; }

    // Simple lat/lon centroid (for mapping on the frontend)
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }

    // Full polygon geometry in SRID 4326 (WGS84)
    public Polygon? Geometry { get; set; }

    public Guid? OwnerId { get; set; }
    public Owner? Owner { get; set; }

    public Guid? JurisdictionId { get; set; }
    public Jurisdiction? Jurisdiction { get; set; }

    public ICollection<Assessment> Assessments { get; set; } = new List<Assessment>();

    public ICollection<Sale> Sales { get; set; } = new List<Sale>();
}
