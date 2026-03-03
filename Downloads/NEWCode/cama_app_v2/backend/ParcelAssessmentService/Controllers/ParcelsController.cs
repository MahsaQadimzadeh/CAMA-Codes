using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Dto;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParcelsController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;

    public ParcelsController(ParcelAssessmentDbContext context)
    {
        _context = context;
    }

    // GET /api/Parcels?query=...
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> Search([FromQuery] string? query)
    {
        var q = (query ?? string.Empty).Trim();

        var parcelsQuery = _context.Parcels
            .AsNoTracking()
            .Where(p =>
                q == "" ||
                p.ParcelNumber.Contains(q) ||
                p.SiteAddress.Contains(q) ||
                p.Id.ToString() == q
            );

        var results = await parcelsQuery
            .Select(p => new ParcelSummaryDto(
                p.Id,
                p.ParcelNumber,
                p.SiteAddress,
                p.LandAreaSqFt,
                p.Latitude,
                p.Longitude,
                _context.Owners.Where(o => o.Id == p.OwnerId).Select(o => o.Name).FirstOrDefault(),
                _context.Jurisdictions.Where(j => j.Id == p.JurisdictionId).Select(j => j.Name).FirstOrDefault(),
                _context.Assessments
                    .AsNoTracking()
                    .Where(a => a.ParcelId == p.Id)
                    .OrderByDescending(a => a.CreatedAt)
                    .Select(a => new AssessmentSnapshotDto(
                        a.TaxYear,
                        a.LandValue,
                        a.BuildingValue,
                        a.TotalAssessedValue,
                        null
                    ))
                    .FirstOrDefault()
            ))
            .ToListAsync();

        return Ok(results);
    }

    // GET /api/Parcels/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ParcelDetailDto>> GetParcelById(Guid id)
    {
        var parcel = await _context.Parcels
            .AsNoTracking()
            .Where(p => p.Id == id)
            .Select(p => new ParcelDetailDto(
                p.Id,
                p.ParcelNumber,
                p.SiteAddress,
                p.LandAreaSqFt,
                p.Latitude,
                p.Longitude,
                p.OwnerId,
                _context.Owners.Where(o => o.Id == p.OwnerId).Select(o => o.Name).FirstOrDefault(),
                p.JurisdictionId,
                _context.Jurisdictions.Where(j => j.Id == p.JurisdictionId).Select(j => j.Name).FirstOrDefault()
            ))
            .FirstOrDefaultAsync();

        if (parcel == null) return NotFound($"Parcel {id} not found.");
        return Ok(parcel);
    }

    // GET /api/Parcels/{id}/assessments
    [HttpGet("{id:guid}/assessments")]
    public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
    {
        var exists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
        if (!exists) return NotFound($"Parcel {id} not found.");

        var items = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == id)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AssessmentDto(
                a.Id,
                a.TaxYear,
                a.LandValue,
                a.BuildingValue,
                a.TotalAssessedValue,
                null,
                a.CreatedAt,
                a.MarketValueEstimate
            ))
            .ToListAsync();

        return Ok(items);
    }

    // GET /api/Parcels/{id}/sales
    [HttpGet("{id:guid}/sales")]
    public async Task<ActionResult<IEnumerable<SaleDto>>> GetSales(Guid id)
    {
        var exists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
        if (!exists) return NotFound($"Parcel {id} not found.");

        var latestAssessed = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == id)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => (decimal?)a.TotalAssessedValue)
            .FirstOrDefaultAsync();

        var items = await _context.Sales
            .AsNoTracking()
            .Where(s => s.ParcelId == id)
            .OrderByDescending(s => s.SaleDate)
            .Select(s => new SaleDto(
                s.Id,
                s.SaleDate,
                s.SalePrice,
                (latestAssessed.HasValue && s.SalePrice != 0)
                    ? latestAssessed.Value / s.SalePrice
                    : 0
            ))
            .ToListAsync();

        return Ok(items);
    }

    // NEW: GET /api/Parcels/map?west=&south=&east=&north=&limit=
    // Returns points for ArcGIS map (Option A). Uses Parcel.Latitude/Longitude (no PostGIS required).
    [HttpGet("map")]
    public async Task<ActionResult<IEnumerable<object>>> MapPoints(
        [FromQuery] double west,
        [FromQuery] double south,
        [FromQuery] double east,
        [FromQuery] double north,
        [FromQuery] int limit = 1500
    )
    {
        if (limit <= 0) limit = 1500;
        if (limit > 5000) limit = 5000;

        // Guard: bbox must be sane
        if (east <= west || north <= south)
            return BadRequest("Invalid bbox. Expect east > west and north > south.");

        var q = _context.Parcels
            .AsNoTracking()
            .Where(p =>
                p.Latitude != null && p.Longitude != null &&
                p.Longitude >= west && p.Longitude <= east &&
                p.Latitude >= south && p.Latitude <= north
            )
            .OrderBy(p => p.ParcelNumber)
            .Take(limit);

        // latest assessment + latest sale per parcel (subqueries)
        var data = await q
            .Select(p => new
            {
                id = p.Id,
                parcelNumber = p.ParcelNumber,
                siteAddress = p.SiteAddress,
                landAreaSqFt = p.LandAreaSqFt,
                latitude = p.Latitude!.Value,
                longitude = p.Longitude!.Value,
                jurisdictionName = _context.Jurisdictions
                    .Where(j => j.Id == p.JurisdictionId)
                    .Select(j => j.Name)
                    .FirstOrDefault(),

                latestAssessment = _context.Assessments
                    .AsNoTracking()
                    .Where(a => a.ParcelId == p.Id)
                    .OrderByDescending(a => a.CreatedAt)
                    .Select(a => new
                    {
                        taxYear = a.TaxYear,
                        landValue = a.LandValue,
                        buildingValue = a.BuildingValue,
                        assessedValue = a.TotalAssessedValue
                    })
                    .FirstOrDefault(),

                latestSale = _context.Sales
                    .AsNoTracking()
                    .Where(s => s.ParcelId == p.Id)
                    .OrderByDescending(s => s.SaleDate)
                    .Select(s => new
                    {
                        saleDate = s.SaleDate,
                        salePrice = s.SalePrice
                    })
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(data);
    }

    // POST /api/Parcels
    [HttpPost]
    public async Task<ActionResult<ParcelDetailDto>> Create([FromBody] CreateParcelDto body)
    {
        if (body == null) return BadRequest("Body is required.");

        var parcelNumber = body.ParcelNumber?.Trim();
        var siteAddress = body.SiteAddress?.Trim();

        if (string.IsNullOrWhiteSpace(parcelNumber))
            return BadRequest("ParcelNumber is required.");

        if (string.IsNullOrWhiteSpace(siteAddress))
            return BadRequest("SiteAddress is required.");

        var parcel = new Parcel
        {
            Id = Guid.NewGuid(),
            ParcelNumber = parcelNumber!,
            SiteAddress = siteAddress!,
            LandAreaSqFt = body.LandAreaSqFt,
            Latitude = body.Latitude,
            Longitude = body.Longitude,
            OwnerId = body.OwnerId,
            JurisdictionId = body.JurisdictionId
        };

        _context.Parcels.Add(parcel);
        await _context.SaveChangesAsync();

        var dto = new ParcelDetailDto(
            parcel.Id,
            parcel.ParcelNumber,
            parcel.SiteAddress,
            parcel.LandAreaSqFt,
            parcel.Latitude,
            parcel.Longitude,
            parcel.OwnerId,
            _context.Owners.Where(o => o.Id == parcel.OwnerId).Select(o => o.Name).FirstOrDefault(),
            parcel.JurisdictionId,
            _context.Jurisdictions.Where(j => j.Id == parcel.JurisdictionId).Select(j => j.Name).FirstOrDefault()
        );

        return CreatedAtAction(nameof(GetParcelById), new { id = parcel.Id }, dto);
    }
}




/////////////////////////////////////////////////////////////////////
// using Microsoft.AspNetCore.Mvc;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using ParcelAssessmentService.Dto;
// using ParcelAssessmentService.Models;

// namespace ParcelAssessmentService.Controllers;

// [ApiController]
// [Route("api/[controller]")]
// public class ParcelsController : ControllerBase
// {
//     private readonly ParcelAssessmentDbContext _context;

//     public ParcelsController(ParcelAssessmentDbContext context)
//     {
//         _context = context;
//     }

//     // ---------------------------------------------------------------------
//     // GET /api/Parcels?query=...
//     // ---------------------------------------------------------------------
//     [HttpGet]
//     public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> Search([FromQuery] string? query)
//     {
//         var q = (query ?? string.Empty).Trim();

//         var parcelsQuery = _context.Parcels
//             .AsNoTracking()
//             .Where(p =>
//                 q == "" ||
//                 p.ParcelNumber.Contains(q) ||
//                 p.SiteAddress.Contains(q) ||
//                 p.Id.ToString() == q
//             );

//         var results = await parcelsQuery
//             .Select(p => new ParcelSummaryDto(
//                 p.Id,
//                 p.ParcelNumber,
//                 p.SiteAddress,
//                 p.LandAreaSqFt,
//                 p.Latitude,
//                 p.Longitude,
//                 _context.Owners
//                     .Where(o => o.Id == p.OwnerId)
//                     .Select(o => o.Name)
//                     .FirstOrDefault(),
//                 _context.Jurisdictions
//                     .Where(j => j.Id == p.JurisdictionId)
//                     .Select(j => j.Name)
//                     .FirstOrDefault(),
//                 _context.Assessments
//                     .AsNoTracking()
//                     .Where(a => a.ParcelId == p.Id)
//                     .OrderByDescending(a => a.CreatedAt)
//                     .Select(a => new AssessmentSnapshotDto(
//                         a.TaxYear,
//                         a.LandValue,
//                         a.BuildingValue,
//                         a.TotalAssessedValue,
//                         null
//                     ))
//                     .FirstOrDefault()
//             ))
//             .ToListAsync();

//         return Ok(results);
//     }

//     // ---------------------------------------------------------------------
//     // GET /api/Parcels/{id}
//     // ---------------------------------------------------------------------
//     [HttpGet("{id:guid}")]
//     public async Task<ActionResult<ParcelDetailDto>> GetParcelById(Guid id)
//     {
//         var parcel = await _context.Parcels
//             .AsNoTracking()
//             .Where(p => p.Id == id)
//             .Select(p => new ParcelDetailDto(
//                 p.Id,
//                 p.ParcelNumber,
//                 p.SiteAddress,
//                 p.LandAreaSqFt,
//                 p.Latitude,
//                 p.Longitude,
//                 p.OwnerId,
//                 _context.Owners
//                     .Where(o => o.Id == p.OwnerId)
//                     .Select(o => o.Name)
//                     .FirstOrDefault(),
//                 p.JurisdictionId,
//                 _context.Jurisdictions
//                     .Where(j => j.Id == p.JurisdictionId)
//                     .Select(j => j.Name)
//                     .FirstOrDefault()
//             ))
//             .FirstOrDefaultAsync();

//         if (parcel == null)
//             return NotFound($"Parcel {id} not found.");

//         return Ok(parcel);
//     }

//     // ---------------------------------------------------------------------
//     // GET /api/Parcels/{id}/assessments
//     // ---------------------------------------------------------------------
//     [HttpGet("{id:guid}/assessments")]
//     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
//     {
//         var exists = await _context.Parcels
//             .AsNoTracking()
//             .AnyAsync(p => p.Id == id);

//         if (!exists)
//             return NotFound($"Parcel {id} not found.");

//         var items = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == id)
//             .OrderByDescending(a => a.CreatedAt)
//             .Select(a => new AssessmentDto(
//                 a.Id,
//                 a.TaxYear,
//                 a.LandValue,
//                 a.BuildingValue,
//                 a.TotalAssessedValue,
//                 null, // Notes not stored on entity
//                 a.CreatedAt,
//                 a.MarketValueEstimate
//             ))
//             .ToListAsync();

//         return Ok(items);
//     }

//     // ---------------------------------------------------------------------
//     // GET /api/Parcels/{id}/sales
//     // ---------------------------------------------------------------------
//     [HttpGet("{id:guid}/sales")]
//     public async Task<ActionResult<IEnumerable<SaleDto>>> GetSales(Guid id)
//     {
//         var exists = await _context.Parcels
//             .AsNoTracking()
//             .AnyAsync(p => p.Id == id);

//         if (!exists)
//             return NotFound($"Parcel {id} not found.");

//         // Latest assessed value for this parcel (used to compute ratio)
//         var latestAssessed = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == id)
//             .OrderByDescending(a => a.CreatedAt)
//             .Select(a => (decimal?)a.TotalAssessedValue)
//             .FirstOrDefaultAsync();

//         var items = await _context.Sales
//             .AsNoTracking()
//             .Where(s => s.ParcelId == id)
//             .OrderByDescending(s => s.SaleDate)
//             .Select(s => new SaleDto(
//                 s.Id,
//                 s.SaleDate, // SaleDto expects DateTime; Sale.SaleDate is DateTime
//                 s.SalePrice,
//                 (latestAssessed.HasValue && s.SalePrice != 0)
//                     ? latestAssessed.Value / s.SalePrice
//                     : 0
//             ))
//             .ToListAsync();

//         return Ok(items);
//     }

//     // ---------------------------------------------------------------------
//     // GET /api/Parcels/map?west=...&south=...&east=...&north=...&limit=2000
//     // Parcel map points (Option 1)
//     // ---------------------------------------------------------------------
//     [HttpGet("map")]
//     public async Task<ActionResult<IEnumerable<ParcelMapPointDto>>> GetMapPoints(
//         [FromQuery] double west,
//         [FromQuery] double south,
//         [FromQuery] double east,
//         [FromQuery] double north,
//         [FromQuery] int limit = 2000
//     )
//     {
//         if (limit <= 0) limit = 2000;
//         if (limit > 10000) limit = 10000;

//         if (west >= east || south >= north)
//             return BadRequest("Invalid bbox. Must satisfy west < east and south < north.");

//         // Parcels with valid coords in bbox
//         var baseQuery = _context.Parcels
//             .AsNoTracking()
//             .Where(p =>
//                 p.Latitude.HasValue && p.Longitude.HasValue &&
//                 p.Longitude.Value >= west && p.Longitude.Value <= east &&
//                 p.Latitude.Value >= south && p.Latitude.Value <= north
//             );

//         // Latest assessment per parcel
//         var latestAssessments = _context.Assessments
//             .AsNoTracking()
//             .GroupBy(a => a.ParcelId)
//             .Select(g => g
//                 .OrderByDescending(x => x.CreatedAt)
//                 .Select(x => new
//                 {
//                     ParcelId = x.ParcelId,
//                     Snapshot = new AssessmentSnapshotDto(
//                         x.TaxYear,
//                         x.LandValue,
//                         x.BuildingValue,
//                         x.TotalAssessedValue,
//                         null
//                     )
//                 })
//                 .FirstOrDefault()
//             );

//         // Latest sale per parcel
//         var latestSales = _context.Sales
//             .AsNoTracking()
//             .GroupBy(s => s.ParcelId)
//             .Select(g => g
//                 .OrderByDescending(x => x.SaleDate)
//                 .Select(x => new
//                 {
//                     ParcelId = x.ParcelId,
//                     Snapshot = new SaleSnapshotDto(
//                         x.SaleDate,
//                         x.SalePrice
//                     )
//                 })
//                 .FirstOrDefault()
//             );

//         // Join parcels with latest assessment/sale + jurisdiction name
//         var items = await (
//             from p in baseQuery
//             join a in latestAssessments on p.Id equals a.ParcelId into ag
//             from a in ag.DefaultIfEmpty()
//             join s in latestSales on p.Id equals s.ParcelId into sg
//             from s in sg.DefaultIfEmpty()
//             select new ParcelMapPointDto(
//                 p.Id,
//                 p.ParcelNumber,
//                 p.SiteAddress,
//                 p.LandAreaSqFt,
//                 p.Latitude!.Value,
//                 p.Longitude!.Value,
//                 _context.Jurisdictions
//                     .Where(j => j.Id == p.JurisdictionId)
//                     .Select(j => j.Name)
//                     .FirstOrDefault(),
//                 a != null ? a.Snapshot : null,
//                 s != null ? s.Snapshot : null
//             )
//         )
//         .Take(limit)
//         .ToListAsync();

//         return Ok(items);
//     }

//     // ---------------------------------------------------------------------
//     // POST /api/Parcels
//     // ---------------------------------------------------------------------
//     [HttpPost]
//     public async Task<ActionResult<ParcelDetailDto>> Create([FromBody] CreateParcelDto body)
//     {
//         if (body == null)
//             return BadRequest("Body is required.");

//         var parcelNumber = body.ParcelNumber?.Trim();
//         var siteAddress = body.SiteAddress?.Trim();

//         if (string.IsNullOrWhiteSpace(parcelNumber))
//             return BadRequest("ParcelNumber is required.");

//         if (string.IsNullOrWhiteSpace(siteAddress))
//             return BadRequest("SiteAddress is required.");

//         var parcel = new Parcel
//         {
//             Id = Guid.NewGuid(),
//             ParcelNumber = parcelNumber!,
//             SiteAddress = siteAddress!,
//             LandAreaSqFt = body.LandAreaSqFt,
//             Latitude = body.Latitude,
//             Longitude = body.Longitude,
//             OwnerId = body.OwnerId,
//             JurisdictionId = body.JurisdictionId
//         };

//         _context.Parcels.Add(parcel);
//         await _context.SaveChangesAsync();

//         var dto = new ParcelDetailDto(
//             parcel.Id,
//             parcel.ParcelNumber,
//             parcel.SiteAddress,
//             parcel.LandAreaSqFt,
//             parcel.Latitude,
//             parcel.Longitude,
//             parcel.OwnerId,
//             _context.Owners
//                 .Where(o => o.Id == parcel.OwnerId)
//                 .Select(o => o.Name)
//                 .FirstOrDefault(),
//             parcel.JurisdictionId,
//             _context.Jurisdictions
//                 .Where(j => j.Id == parcel.JurisdictionId)
//                 .Select(j => j.Name)
//                 .FirstOrDefault()
//         );

//         return CreatedAtAction(nameof(GetParcelById), new { id = parcel.Id }, dto);
//     }
// }

//////////////////////////////////////////////////////////////
// using Microsoft.AspNetCore.Mvc;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using ParcelAssessmentService.Dto;
// using ParcelAssessmentService.Models;

// namespace ParcelAssessmentService.Controllers;

// [ApiController]
// [Route("api/[controller]")]
// public class ParcelsController : ControllerBase
// {
//     private readonly ParcelAssessmentDbContext _context;

//     public ParcelsController(ParcelAssessmentDbContext context)
//     {
//         _context = context;
//     }

//     // GET /api/Parcels?query=...
//     [HttpGet]
//     public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> Search([FromQuery] string? query)
//     {
//         var q = (query ?? string.Empty).Trim();

//         var parcelsQuery = _context.Parcels
//             .AsNoTracking()
//             .Where(p =>
//                 q == "" ||
//                 p.ParcelNumber.Contains(q) ||
//                 p.SiteAddress.Contains(q) ||
//                 p.Id.ToString() == q
//             );

//         var results = await parcelsQuery
//             .Select(p => new ParcelSummaryDto(
//                 p.Id,
//                 p.ParcelNumber,
//                 p.SiteAddress,
//                 p.LandAreaSqFt,
//                 p.Latitude,
//                 p.Longitude,
//                 _context.Owners.Where(o => o.Id == p.OwnerId).Select(o => o.Name).FirstOrDefault(),
//                 _context.Jurisdictions.Where(j => j.Id == p.JurisdictionId).Select(j => j.Name).FirstOrDefault(),
//                 _context.Assessments
//                     .AsNoTracking()
//                     .Where(a => a.ParcelId == p.Id)
//                     .OrderByDescending(a => a.CreatedAt)
//                     .Select(a => new AssessmentSnapshotDto(
//                         a.TaxYear,
//                         a.LandValue,
//                         a.BuildingValue,
//                         a.TotalAssessedValue,
//                         null
//                     ))
//                     .FirstOrDefault()
//             ))
//             .ToListAsync();

//         return Ok(results);
//     }

//     // GET /api/Parcels/{id}
//     [HttpGet("{id:guid}")]
//     public async Task<ActionResult<ParcelDetailDto>> GetParcelById(Guid id)
//     {
//         var parcel = await _context.Parcels
//             .AsNoTracking()
//             .Where(p => p.Id == id)
//             .Select(p => new ParcelDetailDto(
//                 p.Id,
//                 p.ParcelNumber,
//                 p.SiteAddress,
//                 p.LandAreaSqFt,
//                 p.Latitude,
//                 p.Longitude,
//                 p.OwnerId,
//                 _context.Owners.Where(o => o.Id == p.OwnerId).Select(o => o.Name).FirstOrDefault(),
//                 p.JurisdictionId,
//                 _context.Jurisdictions.Where(j => j.Id == p.JurisdictionId).Select(j => j.Name).FirstOrDefault()
//             ))
//             .FirstOrDefaultAsync();

//         if (parcel == null) return NotFound($"Parcel {id} not found.");
//         return Ok(parcel);
//     }

//     // GET /api/Parcels/{id}/assessments
//     [HttpGet("{id:guid}/assessments")]
//     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
//     {
//         var exists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
//         if (!exists) return NotFound($"Parcel {id} not found.");

//         var items = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == id)
//             .OrderByDescending(a => a.CreatedAt)
//             .Select(a => new AssessmentDto(
//                 a.Id,
//                 a.TaxYear,
//                 a.LandValue,
//                 a.BuildingValue,
//                 a.TotalAssessedValue,
//                 null,
//                 a.CreatedAt,
//                 a.MarketValueEstimate
//             ))
//             .ToListAsync();

//         return Ok(items);
//     }

//     // GET /api/Parcels/{id}/sales
//     [HttpGet("{id:guid}/sales")]
//     public async Task<ActionResult<IEnumerable<SaleDto>>> GetSales(Guid id)
//     {
//         var exists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
//         if (!exists) return NotFound($"Parcel {id} not found.");

//         var latestAssessed = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == id)
//             .OrderByDescending(a => a.CreatedAt)
//             .Select(a => (decimal?)a.TotalAssessedValue)
//             .FirstOrDefaultAsync();

//         var items = await _context.Sales
//             .AsNoTracking()
//             .Where(s => s.ParcelId == id)
//             .OrderByDescending(s => s.SaleDate)
//             .Select(s => new SaleDto(
//                 s.Id,
//                 // FIX: SaleDto expects DateTime, and Sale.SaleDate is DateTime
//                 s.SaleDate,
//                 s.SalePrice,
//                 (latestAssessed.HasValue && s.SalePrice != 0)
//                     ? latestAssessed.Value / s.SalePrice
//                     : 0
//             ))
//             .ToListAsync();

//         return Ok(items);
//     }

//     // POST /api/Parcels
//     [HttpPost]
//     public async Task<ActionResult<ParcelDetailDto>> Create([FromBody] CreateParcelDto body)
//     {
//         if (body == null) return BadRequest("Body is required.");

//         var parcelNumber = body.ParcelNumber?.Trim();
//         var siteAddress = body.SiteAddress?.Trim();

//         if (string.IsNullOrWhiteSpace(parcelNumber))
//             return BadRequest("ParcelNumber is required.");

//         if (string.IsNullOrWhiteSpace(siteAddress))
//             return BadRequest("SiteAddress is required.");

//         var parcel = new Parcel
//         {
//             Id = Guid.NewGuid(),
//             ParcelNumber = parcelNumber!,
//             SiteAddress = siteAddress!,
//             LandAreaSqFt = body.LandAreaSqFt,
//             Latitude = body.Latitude,
//             Longitude = body.Longitude,
//             OwnerId = body.OwnerId,
//             JurisdictionId = body.JurisdictionId
//         };

//         _context.Parcels.Add(parcel);
//         await _context.SaveChangesAsync();

//         var dto = new ParcelDetailDto(
//             parcel.Id,
//             parcel.ParcelNumber,
//             parcel.SiteAddress,
//             parcel.LandAreaSqFt,
//             parcel.Latitude,
//             parcel.Longitude,
//             parcel.OwnerId,
//             _context.Owners.Where(o => o.Id == parcel.OwnerId).Select(o => o.Name).FirstOrDefault(),
//             parcel.JurisdictionId,
//             _context.Jurisdictions.Where(j => j.Id == parcel.JurisdictionId).Select(j => j.Name).FirstOrDefault()
//         );

//         return CreatedAtAction(nameof(GetParcelById), new { id = parcel.Id }, dto);
//     }
// }
