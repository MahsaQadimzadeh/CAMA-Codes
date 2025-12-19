using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Models;

public class Assessment
{
    public Guid Id { get; set; }

    [Required]
    public Guid ParcelId { get; set; }

    [JsonIgnore]
    public Parcel? Parcel { get; set; }

    [Required]
    public int TaxYear { get; set; }

    public decimal LandValue { get; set; }
    public decimal BuildingValue { get; set; }

    public decimal TotalAssessedValue => LandValue + BuildingValue;

    public decimal? MarketValueEstimate { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}



/////////////////////////////////////////////////////
// using System.ComponentModel.DataAnnotations;

// namespace ParcelAssessmentService.Models;

// public class Assessment
// {
//     public Guid Id { get; set; }

//     [Required]
//     public Guid ParcelId { get; set; }
//     public Parcel? Parcel { get; set; }

//     [Required]
//     public int TaxYear { get; set; }

//     public decimal LandValue { get; set; }
//     public decimal BuildingValue { get; set; } //Buiding Value
    
//     public decimal TotalAssessedValue => LandValue + BuildingValue;

//     public decimal? MarketValueEstimate { get; set; }

//     public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
// }
