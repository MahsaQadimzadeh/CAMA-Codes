using System;

namespace ParcelAssessmentService.Dto;

public record JurisdictionDto(
    Guid Id,
    string Name,
    string? Code
);

// POST /api/Jurisdictions
public record CreateJurisdictionDto(
    string Name,
    string? Code
);

