using System.ComponentModel.DataAnnotations;

namespace ParcelAssessmentService.Dto;

public class UpdateAssessmentDto
{
    [Required]
    public int TaxYear { get; set; }

    [Required]
    public decimal LandValue { get; set; }

    [Required]
    public decimal BuildingValue { get; set; }

    public decimal? MarketValueEstimate { get; set; }
}
