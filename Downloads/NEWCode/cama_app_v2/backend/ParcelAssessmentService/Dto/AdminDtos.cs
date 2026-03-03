using System;

namespace ParcelAssessmentService.Dto;

// Example "admin" creates. Keep only if referenced by Admin controllers/routes.
public record AdminCreateParcelDto(
    string ParcelNumber,
    string SiteAddress,
    decimal LandAreaSqFt,
    double? Latitude,
    double? Longitude,
    Guid? OwnerId,
    Guid? JurisdictionId
);

public record AdminCreateAssessmentDto(
    Guid ParcelId,
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal? MarketValueEstimate
);

public record AdminCreateSaleDto(
    Guid ParcelId,
    DateTime SaleDate,
    decimal SalePrice
);

//////////////////////////////////////////////
// // backend/ParcelAssessmentService/Dto/AdminDtos.cs
// namespace ParcelAssessmentService.Dto;

// public record AdminOwnerDto(Guid Id, string Name, string? MailingAddress);
// public record AdminJurisdictionDto(Guid Id, string Name, string? Code);

// public record AdminCreateOwnerDto(string Name, string? MailingAddress);
// public record AdminCreateJurisdictionDto(string Name, string? Code);

// public record AdminCreateParcelDto(
//     string ParcelNumber,
//     string SiteAddress,
//     decimal LandAreaSqFt,
//     decimal? Latitude,
//     decimal? Longitude,
//     Guid? OwnerId,
//     Guid? JurisdictionId
// );

// public record AdminCreateAssessmentDto(
//     Guid ParcelId,
//     int TaxYear,
//     decimal LandValue,
//     decimal BuildingValue,
//     decimal? MarketValueEstimate,
//     DateTime? CreatedAt
// );

// // public record CreateSaleDto(
// //     Guid ParcelId,
// //     DateTime SaleDate,
// //     decimal SalePrice
// // );


// // Dto/AdminDto.cs
// public record AdminCreateSaleDto(
//     Guid ParcelId,
//     DateTimeOffset SaleDate,
//     decimal SalePrice,
//     string? BuyerName,
//     string? SellerName,
//     string? InstrumentType,
//     bool IsArmsLength
// );
