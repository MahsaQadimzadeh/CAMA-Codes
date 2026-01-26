using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Models;

public class Owner
{
    public Guid Id { get; set; }

    [Required, MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(256)]
    public string? MailingAddress { get; set; }

    // Prevent cycles if an entity ever gets serialized
    [JsonIgnore]
    public ICollection<Parcel> Parcels { get; set; } = new List<Parcel>();
}
