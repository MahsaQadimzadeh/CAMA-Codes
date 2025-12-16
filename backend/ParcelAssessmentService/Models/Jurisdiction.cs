using System.ComponentModel.DataAnnotations;

namespace ParcelAssessmentService.Models;

public class Jurisdiction
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(128)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(16)]
    public string? Code { get; set; }

    public ICollection<Parcel> Parcels { get; set; } = new List<Parcel>();
}
