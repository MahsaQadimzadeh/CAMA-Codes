# CAMA Backend (v2)

ASP.NET Core 8 Web API with:

- Parcels, Assessments, Owners, Jurisdictions
- Sales + simple ratio study endpoint
- PostGIS geometry for parcels using NetTopologySuite
- Bounding box spatial query (`GET /api/parcels/byExtent`)

## Migrations

After updating the code, create and apply migrations:

```bash
cd backend/ParcelAssessmentService
dotnet restore
dotnet tool install --global dotnet-ef   # if not yet installed
dotnet ef migrations add InitialCreate
dotnet ef database update
```

Or, if you already had an InitialCreate, use a new name like `AddGeometryAndSales`.
