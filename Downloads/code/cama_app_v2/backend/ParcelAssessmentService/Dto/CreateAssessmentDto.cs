using System.ComponentModel.DataAnnotations;

namespace ParcelAssessmentService.Dto;

public class CreateAssessmentDto
{
    [Required]
    public Guid ParcelId { get; set; }

    [Required]
    public int TaxYear { get; set; }

    [Required]
    public decimal LandValue { get; set; }

    [Required]
    public decimal BuildingValue { get; set; }

    public decimal? MarketValueEstimate { get; set; }
}
