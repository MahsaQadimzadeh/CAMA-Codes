namespace ParcelAssessmentService.Dto;

// Used for "latest assessment" snapshot in search results
public record AssessmentSnapshotDto(
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal AssessedValue,
    string? Notes
);

// Used for parcel detail + assessments list endpoints
public record AssessmentDto(
    Guid Id,
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal AssessedValue,
    string? Notes
);

// Sales shown in parcel detail
public record SaleDto(
    Guid Id,
    DateOnly SaleDate,
    decimal SalePrice,
    decimal AssessmentToSaleRatio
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
    string? OwnerName,
    Guid? JurisdictionId,
    string? JurisdictionName,
    List<AssessmentDto> Assessments,
    List<SaleDto> Sales
);





/////////////////////////////////////////////////////////
// namespace ParcelAssessmentService.Dto;
// public record AssessmentSnapshotDto(
//     int TaxYear,
//     decimal LandValue,
//     decimal BuildingValue,
//     decimal AssessedValue,
//     string? RiskBand
// );

// public record AssessmentDto(
//     Guid Id,
//     int TaxYear,
//     decimal LandValue,
//     decimal BuildingValue,
//     decimal AssessedValue,
//     string? RiskBand
// );

// public record SaleDto(
//     Guid Id,
//     DateOnly SaleDate,
//     decimal SalePrice,
//     decimal SalesRatio
// );

// public record ParcelSummaryDto(
//     Guid Id,
//     string ParcelNumber,
//     string SiteAddress,
//     double LandAreaSqFt,
//     double? Latitude,
//     double? Longitude,
//     string? OwnerName,
//     string? JurisdictionName,
//     AssessmentSnapshotDto? LatestAssessment
// );

// public record ParcelDetailDto(
//     Guid Id,
//     string ParcelNumber,
//     string SiteAddress,
//     double LandAreaSqFt,
//     double? Latitude,
//     double? Longitude,
//     Guid? OwnerId,
//     string? OwnerName,
//     Guid? JurisdictionId,
//     string? JurisdictionName,
//     IReadOnlyList<AssessmentDto> Assessments,
//     IReadOnlyList<SaleDto> Sales
// );

// public record CreateParcelDto(
//     string ParcelNumber,
//     string SiteAddress,
//     double LandAreaSqFt,
//     double? Latitude,
//     double? Longitude,
//     Guid? OwnerId,
//     Guid? JurisdictionId
// );

// public record UpdateParcelDto(
//     string ParcelNumber,
//     string SiteAddress,
//     double LandAreaSqFt,
//     double? Latitude,
//     double? Longitude,
//     Guid? OwnerId,
//     Guid? JurisdictionId
// );


// ///////////////////////////////////////////////
// // namespace ParcelAssessmentService.Dto;

// // public record AssessmentSnapshotDto(
// //     int TaxYear,
// //     decimal LandValue,
// //     decimal BuildingValue,
// //     decimal AssessedValue,
// //     string? RiskBand);

// // public record AssessmentDto(
// //     Guid Id,
// //     int TaxYear,
// //     decimal LandValue,
// //     decimal BuildingValue,
// //     decimal AssessedValue,
// //     string? RiskBand);

// // public record SaleDto(
// //     Guid Id,
// //     DateOnly SaleDate,
// //     decimal SalePrice,
// //     decimal SalesRatio);

// // public record ParcelSummaryDto(
// //     Guid Id,
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     string? OwnerName,
// //     string? JurisdictionName,
// //     AssessmentSnapshotDto? LatestAssessment);

// // public record ParcelDetailDto(
// //     Guid Id,
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     Guid? OwnerId,
// //     string? OwnerName,
// //     Guid? JurisdictionId,
// //     string? JurisdictionName,
// //     IReadOnlyList<AssessmentDto> Assessments,
// //     IReadOnlyList<SaleDto> Sales);

// // public record CreateParcelDto(
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     Guid? OwnerId,
// //     Guid? JurisdictionId);

// // public record UpdateParcelDto(
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     Guid? OwnerId,
// //     Guid? JurisdictionId);

// ////////////////////////////////////////////////////////
// // / // backend/ParcelAssessmentService/Dto/ParcelDTOs.cs
// // namespace ParcelAssessmentService.Dto;

// // public record AssessmentSnapshotDto(
// //     int TaxYear,
// //     decimal LandValue,
// //     decimal BuildingValue,
// //     decimal AssessedValue,
// //     string? RiskBand);

// // public record AssessmentDto(
// //     Guid Id,
// //     int TaxYear,
// //     decimal LandValue,
// //     decimal BuildingValue,
// //     decimal AssessedValue,
// //     string? RiskBand);

// // public record SaleDto(
// //     Guid Id,
// //     DateOnly SaleDate,
// //     decimal SalePrice,
// //     decimal SalesRatio);

// // public record ParcelSummaryDto(
// //     Guid Id,
// //     string ParcelNumber,
// //     string SiteAddress,
// //     double ParcelDTos.cs":
// //     ,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     string? OwnerName,
// //     string? JurisdictionName,
// //     AssessmentSnapshotDto? LatestAssessment);

// // public record ParcelDetailDto(
// //     Guid Id,
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     Guid? OwnerId,
// //     string? OwnerName,
// //     Guid? JurisdictionId,
// //     string? JurisdictionName,
// //     IReadOnlyList<AssessmentDto> Assessments,
// //     IReadOnlyList<SaleDto> Sales);

// // public record CreateParcelDto(
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     Guid? OwnerId,
// //     Guid? JurisdictionId);

// // public record UpdateParcelDto(
// //     string ParcelNumber,
// //     string SiteAddress,
// //     decimal LandAreaSqFt,
// //     decimal? Latitude,
// //     decimal? Longitude,
// //     Guid? OwnerId,
// //     Guid? JurisdictionId);
