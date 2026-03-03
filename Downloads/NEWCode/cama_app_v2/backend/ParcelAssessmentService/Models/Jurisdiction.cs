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

    [JsonIgnore]
    public ICollection<Parcel> Parcels { get; set; } = new List<Parcel>();
}
