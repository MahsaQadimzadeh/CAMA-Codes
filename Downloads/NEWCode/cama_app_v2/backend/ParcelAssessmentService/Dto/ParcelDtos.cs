using System;

namespace ParcelAssessmentService.Dto;

// Used for "latest assessment" snapshot in parcel search results
public record AssessmentSnapshotDto(
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal AssessedValue,
    string? Notes
);

// Parcel list (search)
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

// Parcel detail view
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

// POST /api/Parcels
public record CreateParcelDto(
    string ParcelNumber,
    string SiteAddress,
    decimal LandAreaSqFt,
    double? Latitude,
    double? Longitude,
    Guid? OwnerId,
    Guid? JurisdictionId
);
