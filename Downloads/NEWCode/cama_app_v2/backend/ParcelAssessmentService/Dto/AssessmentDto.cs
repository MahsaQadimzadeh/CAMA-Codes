using System;

namespace ParcelAssessmentService.Dto;

// Returned by GET /api/Parcels/{id}/assessments and similar endpoints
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

// POST /api/Assessments
public record CreateAssessmentDto(
    Guid ParcelId,
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal? MarketValueEstimate
);
