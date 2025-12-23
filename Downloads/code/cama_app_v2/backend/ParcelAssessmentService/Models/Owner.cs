using System.ComponentModel.DataAnnotations;

namespace ParcelAssessmentService.Models;

public class Owner
{
    public Guid Id { get; set; }

    [Required]
    [MaxLength(256)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(256)]
    public string? MailingAddress { get; set; }

    public ICollection<Parcel> Parcels { get; set; } = new List<Parcel>();
}
