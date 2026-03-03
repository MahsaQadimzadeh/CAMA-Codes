using System;

namespace ParcelAssessmentService.Dto;

public record ParcelMapPointDto(
    Guid Id,
    string ParcelNumber,
    string SiteAddress,
    decimal LandAreaSqFt,
    double Latitude,
    double Longitude,
    string? JurisdictionName,
    AssessmentSnapshotDto? LatestAssessment,
    SaleSnapshotDto? LatestSale
);

public record SaleSnapshotDto(
    DateTime SaleDate,
    decimal SalePrice
);
