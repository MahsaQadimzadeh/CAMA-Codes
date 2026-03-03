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

    // Required by DB NOT NULL constraint
    [Required]
    public bool IsArmsLength { get; set; }
}


//////////////////////////////
// using System.ComponentModel.DataAnnotations;
// using System.Text.Json.Serialization;

// namespace ParcelAssessmentService.Models;

// public class Sale
// {
//     public Guid Id { get; set; }

//     [Required]
//     public Guid ParcelId { get; set; }

//     [JsonIgnore]
//     public Parcel? Parcel { get; set; }

//     // Keep DateTime everywhere to avoid DateOnly/DateTime build issues
//     [Required]
//     public DateTime SaleDate { get; set; }

//     [Required]
//     public decimal SalePrice { get; set; }
// }



///////////////////////////////////////
// using System.ComponentModel.DataAnnotations;
// using System.Text.Json.Serialization;

// namespace ParcelAssessmentService.Models;

// public class Sale
// {
//     public Guid Id { get; set; }

//     [Required]
//     public Guid ParcelId { get; set; }

//     [JsonIgnore]
//     public Parcel? Parcel { get; set; }

//     [Required]
//     public DateTime SaleDate { get; set; }

//     [Required]
//     public decimal SalePrice { get; set; }
// }
