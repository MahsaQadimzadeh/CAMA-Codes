using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Models;

public class Parcel
{
    public Guid Id { get; set; }

    [Required]
    public string ParcelNumber { get; set; } = string.Empty;

    [Required]
    public string SiteAddress { get; set; } = string.Empty;

    public decimal LandAreaSqFt { get; set; }
    // public double? Latitude { get; set; }
    // public double? Longitude { get; set; }
    public decimal? Latitude { get; set; }
    public decimal? Longitude { get; set; }


    public Guid? OwnerId { get; set; }
    [JsonIgnore]
    public Owner? Owner { get; set; }

    public Guid? JurisdictionId { get; set; }
    [JsonIgnore]
    public Jurisdiction? Jurisdiction { get; set; }

    // IMPORTANT: prevent cycles if a Parcel entity is ever serialized
    [JsonIgnore]
    public List<Assessment> Assessments { get; set; } = new();

    [JsonIgnore]
    public List<Sale> Sales { get; set; } = new();
}
