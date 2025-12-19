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
    public DateTime SaleDate { get; set; }

    [Required]
    public decimal SalePrice { get; set; }

    // rest unchanged...
}



//////////////////////////////////////////////////////
// using System.ComponentModel.DataAnnotations;

// namespace ParcelAssessmentService.Models;

// public class Sale
// {
//     public Guid Id { get; set; }

//     [Required]
//     public Guid ParcelId { get; set; }
//     public Parcel? Parcel { get; set; }

//     [Required]
//     public DateTime SaleDate { get; set; }

//     [Required]
//     public decimal SalePrice { get; set; }

//     [MaxLength(256)]
//     public string? BuyerName { get; set; }

//     [MaxLength(256)]
//     public string? SellerName { get; set; }

//     [MaxLength(64)]
//     public string? InstrumentType { get; set; }

//     public bool IsArmsLength { get; set; } = true;
// }
