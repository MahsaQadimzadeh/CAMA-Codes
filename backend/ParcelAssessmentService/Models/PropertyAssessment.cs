namespace ParcelAssessmentService.Models;

public class PropertyAssessment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string ParcelId { get; set; } = string.Empty;

    // Basic location info
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;

    // Values
    public decimal LandValue { get; set; }
    public decimal BuildingValue { get; set; }

    // Computed total value
    public decimal AssessedValue => LandValue + BuildingValue;

    // Simple risk band example
    public string RiskBand =>
        AssessedValue switch
        {
            < 100_000m => "Low",
            < 500_000m => "Medium",
            _          => "High"
        };
}
