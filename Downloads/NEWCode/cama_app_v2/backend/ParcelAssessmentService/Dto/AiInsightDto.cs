namespace ParcelAssessmentService.Dto;

public record AiInsightDto(
    Guid ParcelId,
    int TaxYear,
    decimal AssessedValue,
    decimal? BenchmarkValue,
    decimal? Difference,
    decimal? PercentDifference,
    string RiskBand,
    string Message,
    string ModelVersion);
