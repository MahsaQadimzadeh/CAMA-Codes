using System;

namespace ParcelAssessmentService.Dto;

public record OwnerDto(
    Guid Id,
    string Name,
    string? MailingAddress
);

// POST /api/Owners
public record CreateOwnerDto(
    string Name,
    string? MailingAddress
);
