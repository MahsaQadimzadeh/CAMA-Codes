using System;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace ParcelAssessmentService.Dto;

// Returned by GET endpoints
public record SaleDto(
    Guid Id,
    DateTime SaleDate,
    decimal SalePrice,
    decimal AssessmentToSaleRatio
);

// POST /api/Sales
public class CreateSaleDto
{
    [Required]
    [JsonPropertyName("parcelId")]
    public Guid ParcelId { get; set; }

    [Required]
    [JsonPropertyName("saleDate")]
    public DateTime SaleDate { get; set; }

    [Required]
    [JsonPropertyName("salePrice")]
    public decimal SalePrice { get; set; }

    // ✅ REQUIRED due to NOT NULL constraint in DB
    // Swagger JSON must include "isArmsLength": true/false
    [Required]
    [JsonPropertyName("isArmsLength")]
    public bool IsArmsLength { get; set; }
}


/////////////////////////////////////////////////////////////
// namespace ParcelAssessmentService.Dto;

// public record SaleDto(
//     Guid Id,
//     DateTime SaleDate,
//     decimal SalePrice,
//     decimal? AssessmentToSaleRatio
// );

// public record CreateSaleDto(
//     Guid ParcelId,
//     DateTime SaleDate,
//     decimal SalePrice
// );


///////////////////////////////////////////////////////////
// using System;

// namespace ParcelAssessmentService.Dto;

// // Returned by GET /api/Parcels/{id}/sales and similar endpoints
// public record SaleDto(
//     Guid Id,
//     DateTime SaleDate,
//     decimal SalePrice,
//     decimal AssessmentToSaleRatio
// );

// // POST /api/Sales
// public record CreateSaleDto(
//     Guid ParcelId,
//     DateTime SaleDate,
//     decimal SalePrice
// );
