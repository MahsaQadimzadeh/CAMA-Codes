using System.ComponentModel.DataAnnotations;

namespace ParcelAssessmentService.Dto;

public class CreateSaleDto
{
    [Required]
    public Guid ParcelId { get; set; }

    [Required]
    public DateTimeOffset SaleDate { get; set; }

    [Required]
    public decimal SalePrice { get; set; }

    // DB nullable
    public string? BuyerName { get; set; }
    public string? SellerName { get; set; }
    public string? InstrumentType { get; set; }

    // DB NOT NULL
    [Required]
    public bool IsArmsLength { get; set; }
}
