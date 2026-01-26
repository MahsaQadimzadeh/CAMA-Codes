using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Models;

public class Assessment
{
    public Guid Id { get; set; }

    [Required]
    public Guid ParcelId { get; set; }

    // Prevent Assessment -> Parcel -> Assessments -> Parcel loop
    [JsonIgnore]
    public Parcel? Parcel { get; set; }

    [Required]
    public int TaxYear { get; set; }

    [Required]
    public decimal LandValue { get; set; }

    [Required]
    public decimal BuildingValue { get; set; }

    public decimal TotalAssessedValue => LandValue + BuildingValue;

    public decimal? MarketValueEstimate { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
