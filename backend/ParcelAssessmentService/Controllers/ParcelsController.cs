using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Models;
using ParcelAssessmentService.Dto;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParcelsController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;
    private readonly GeometryFactory _geometryFactory;

    public ParcelsController(ParcelAssessmentDbContext context)
    {
        _context = context;
        _geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
    }

    // GET: api/parcels?query=123 Main
    // Return ParcelSummaryDto so frontend can read latestAssessment
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> SearchParcels([FromQuery] string? query)
    {
        var q = _context.Parcels
            .AsNoTracking()
            .Include(p => p.Owner)
            .Include(p => p.Jurisdiction)
            .Include(p => p.Assessments)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var trimmed = query.Trim().ToLower();

            q = q.Where(p =>
                p.ParcelNumber.ToLower().Contains(trimmed) ||
                p.SiteAddress.ToLower().Contains(trimmed) ||
                p.Id.ToString().ToLower() == trimmed
            );
        }

        var parcels = await q
            .OrderBy(p => p.ParcelNumber)
            .Take(200)
            .ToListAsync();

        var results = parcels.Select(p =>
        {
            var latest = p.Assessments?
                .OrderByDescending(a => a.TaxYear)
                .FirstOrDefault();

            AssessmentSnapshotDto? latestDto = null;
            if (latest != null)
            {
                latestDto = new AssessmentSnapshotDto(
                    latest.TaxYear,
                    latest.LandValue,
                    latest.BuildingValue,
                    latest.LandValue + latest.BuildingValue,
                    null
                );
            }

            // FIX: LandAreaSqFt is decimal in model, DTO expects double
            var landAreaSqFtDouble = Convert.ToDouble(p.LandAreaSqFt);

            // FIX: If model latitude/longitude are decimal?, convert to double?
            double? lat = p.Latitude.HasValue ? Convert.ToDouble(p.Latitude.Value) : (double?)null;
            double? lon = p.Longitude.HasValue ? Convert.ToDouble(p.Longitude.Value) : (double?)null;

            return new ParcelSummaryDto(
                p.Id,
                p.ParcelNumber,
                p.SiteAddress,
                landAreaSqFtDouble,
                lat,
                lon,
                p.Owner?.Name,
                p.Jurisdiction?.Name,
                latestDto
            );
        }).ToList();

        return Ok(results);
    }

    // GET: api/parcels/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ParcelDetailDto>> GetParcel(Guid id)
    {
        var parcel = await _context.Parcels
            .AsNoTracking()
            .Include(p => p.Owner)
            .Include(p => p.Jurisdiction)
            .Include(p => p.Assessments)
            .Include(p => p.Sales)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (parcel == null)
            return NotFound();

        var assessments = (parcel.Assessments ?? new List<Assessment>())
            .OrderByDescending(a => a.TaxYear)
            .Select(a => new AssessmentDto(
                a.Id,
                a.TaxYear,
                a.LandValue,
                a.BuildingValue,
                a.LandValue + a.BuildingValue,
                null
            ))
            .ToList();

        var latestAssessedValue = assessments.FirstOrDefault()?.AssessedValue ?? 0m;

        var sales = (parcel.Sales ?? new List<Sale>())
            .OrderByDescending(s => s.SaleDate)
            .Select(s => new SaleDto(
                s.Id,
                DateOnly.FromDateTime(s.SaleDate),
                s.SalePrice,
                s.SalePrice == 0m ? 0m : (latestAssessedValue / s.SalePrice)
            ))
            .ToList();

        // FIX: same conversions here
        var landAreaSqFtDouble = Convert.ToDouble(parcel.LandAreaSqFt);
        double? lat = parcel.Latitude.HasValue ? Convert.ToDouble(parcel.Latitude.Value) : (double?)null;
        double? lon = parcel.Longitude.HasValue ? Convert.ToDouble(parcel.Longitude.Value) : (double?)null;

        var dto = new ParcelDetailDto(
            parcel.Id,
            parcel.ParcelNumber,
            parcel.SiteAddress,
            landAreaSqFtDouble,
            lat,
            lon,
            parcel.OwnerId,
            parcel.Owner?.Name,
            parcel.JurisdictionId,
            parcel.Jurisdiction?.Name,
            assessments,
            sales
        );

        return Ok(dto);
    }
}
