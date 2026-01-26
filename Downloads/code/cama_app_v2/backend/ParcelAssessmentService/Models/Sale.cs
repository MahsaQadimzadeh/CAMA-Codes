using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Models;

public class Sale
{
    public Guid Id { get; set; }

    [Required]
    public Guid ParcelId { get; set; }

    [JsonIgnore]
    public Parcel? Parcel { get; set; }

    [Required]
    public DateTimeOffset SaleDate { get; set; }

    [Required]
    public decimal SalePrice { get; set; }

    public string? BuyerName { get; set; }
    public string? SellerName { get; set; }
    public string? InstrumentType { get; set; }

    [Required]
    public bool IsArmsLength { get; set; }
}
