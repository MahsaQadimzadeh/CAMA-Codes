namespace ParcelAssessmentService.Dto;

// latest assessment snapshot for parcel list/search
public record AssessmentSnapshotDto(
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal AssessedValue,
    string? Notes
);

// assessment list rows
public record AssessmentDto(
    Guid Id,
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal AssessedValue,
    string? Notes,
    DateTime CreatedAt,
    decimal? MarketValueEstimate
);

// sale list rows
public record SaleDto(
    Guid Id,
    DateOnly SaleDate,
    decimal SalePrice,
    decimal AssessmentToSaleRatio
);

// parcel list/search row
public record ParcelSummaryDto(
    Guid Id,
    string ParcelNumber,
    string SiteAddress,
    decimal LandAreaSqFt,
    double? Latitude,
    double? Longitude,
    string? OwnerName,
    string? JurisdictionName,
    AssessmentSnapshotDto? LatestAssessment
);

// parcel detail view (tabs use this)
public record ParcelDetailDto(
    Guid Id,
    string ParcelNumber,
    string SiteAddress,
    decimal LandAreaSqFt,
    double? Latitude,
    double? Longitude,
    Guid? OwnerId,
    string? Owner,
    Guid? JurisdictionId,
    string? Jurisdiction
);
