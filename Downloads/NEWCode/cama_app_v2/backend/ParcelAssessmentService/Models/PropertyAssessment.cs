namespace ParcelAssessmentService.Models;

// This is a computed/view model, not an EF navigation model
public class PropertyAssessment
{
    public Guid Id { get; set; } = Guid.NewGuid();

    // Use Guid to match your real Parcel Id type
    public Guid ParcelId { get; set; }

    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;

    public decimal LandValue { get; set; }
    public decimal BuildingValue { get; set; }

    public decimal AssessedValue => LandValue + BuildingValue;

    public string RiskBand =>
        AssessedValue switch
        {
            < 100_000m => "Low",
            < 500_000m => "Medium",
            _ => "High"
        };
}
