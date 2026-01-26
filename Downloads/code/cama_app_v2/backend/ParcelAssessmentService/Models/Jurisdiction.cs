using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Models;

public class Jurisdiction
{
    public Guid Id { get; set; }

    [Required, MaxLength(128)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(16)]
    public string? Code { get; set; }

    // Prevent cycles if an entity ever gets serialized
    [JsonIgnore]
    public ICollection<Parcel> Parcels { get; set; } = new List<Parcel>();
}
