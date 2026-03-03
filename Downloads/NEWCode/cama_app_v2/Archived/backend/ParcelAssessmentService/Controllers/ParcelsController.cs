// backend/ParcelAssessmentService/Controllers/ParcelsController.cs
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

    private static double? ToDouble(object? value)
    {
        if (value == null) return null;

        // Handles double, float, decimal, int, etc.
        try { return Convert.ToDouble(value); }
        catch { return null; }
    }

    // ---------------------------------------------------------------------
    // SEARCH (parcel list)
    // GET api/parcels?query=...
    // ---------------------------------------------------------------------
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
                ToDouble(p.Latitude),
                ToDouble(p.Longitude),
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

    // ---------------------------------------------------------------------
    // PARCEL DETAIL
    // GET api/parcels/{id}
    // ---------------------------------------------------------------------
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
                ToDouble(p.Latitude),
                ToDouble(p.Longitude),
                p.OwnerId,
                _context.Owners.Where(o => o.Id == p.OwnerId).Select(o => o.Name).FirstOrDefault(),
                p.JurisdictionId,
                _context.Jurisdictions.Where(j => j.Id == p.JurisdictionId).Select(j => j.Name).FirstOrDefault()
            ))
            .FirstOrDefaultAsync();

        if (parcel == null) return NotFound($"Parcel {id} not found.");
        return Ok(parcel);
    }

    // ---------------------------------------------------------------------
    // ASSESSMENTS TAB
    // GET api/parcels/{id}/assessments
    // ---------------------------------------------------------------------
    [HttpGet("{id:guid}/assessments")]
    public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
    {
        var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
        if (!parcelExists) return NotFound($"Parcel {id} not found.");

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

    // ---------------------------------------------------------------------
    // DELETE PARCEL
    // DELETE api/parcels/{id}
    // ---------------------------------------------------------------------
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteParcel(Guid id)
    {
        var parcel = await _context.Parcels.FindAsync(id);
        if (parcel == null) return NotFound();

        _context.Parcels.Remove(parcel);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}










///////////////////////////////////////////////
// // backend/ParcelAssessmentService/Controllers/ParcelsController.cs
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

//     private static double? ToDouble(object? value)
//     {
//         if (value == null) return null;

//         // Handles double, float, decimal, int, etc.
//         try { return Convert.ToDouble(value); }
//         catch { return null; }
//     }

//     // ---------------------------------------------------------------------
//     // SEARCH (parcel list)
//     // GET api/parcels?query=...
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
//                 ToDouble(p.Latitude),
//                 ToDouble(p.Longitude),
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

//     // ---------------------------------------------------------------------
//     // PARCEL DETAIL
//     // GET api/parcels/{id}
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
//                 ToDouble(p.Latitude),
//                 ToDouble(p.Longitude),
//                 p.OwnerId,
//                 _context.Owners.Where(o => o.Id == p.OwnerId).Select(o => o.Name).FirstOrDefault(),
//                 p.JurisdictionId,
//                 _context.Jurisdictions.Where(j => j.Id == p.JurisdictionId).Select(j => j.Name).FirstOrDefault()
//             ))
//             .FirstOrDefaultAsync();

//         if (parcel == null) return NotFound($"Parcel {id} not found.");
//         return Ok(parcel);
//     }

//     // ---------------------------------------------------------------------
//     // ASSESSMENTS TAB
//     // GET api/parcels/{id}/assessments
//     // ---------------------------------------------------------------------
//     [HttpGet("{id:guid}/assessments")]
//     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
//     {
//         var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
//         if (!parcelExists) return NotFound($"Parcel {id} not found.");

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

//     // ---------------------------------------------------------------------
//     // DELETE PARCEL
//     // DELETE api/parcels/{id}
//     // ---------------------------------------------------------------------
//     [HttpDelete("{id:guid}")]
//     public async Task<IActionResult> DeleteParcel(Guid id)
//     {
//         var parcel = await _context.Parcels.FindAsync(id);
//         if (parcel == null) return NotFound();

//         _context.Parcels.Remove(parcel);
//         await _context.SaveChangesAsync();

//         return NoContent();
//     }
// }


// /////////////////////////////////////////////////////////////////////////
// // // backend/ParcelAssessmentService/Controllers/ParcelsController.cs
// // using Microsoft.AspNetCore.Mvc;
// // using Microsoft.EntityFrameworkCore;
// // using ParcelAssessmentService.Data;
// // using ParcelAssessmentService.Dto;
// // using ParcelAssessmentService.Models;

// // namespace ParcelAssessmentService.Controllers;

// // [ApiController]
// // [Route("api/[controller]")]
// // public class ParcelsController : ControllerBase
// // {
// //     private readonly ParcelAssessmentDbContext _context;

// //     public ParcelsController(ParcelAssessmentDbContext context)
// //     {
// //         _context = context;
// //     }

// //     // ---------------------------------------------------------------------
// //     // SEARCH (parcel list)
// //     // GET /api/Parcels?query=...
// //     // ---------------------------------------------------------------------
// //     [HttpGet]
// //     public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> Search([FromQuery] string? query)
// //     {
// //         var q = (query ?? string.Empty).Trim();

// //         var parcelsQuery = _context.Parcels
// //             .AsNoTracking()
// //             .Include(p => p.Owner)
// //             .Include(p => p.Jurisdiction)
// //             .Where(p =>
// //                 q == "" ||
// //                 EF.Functions.ILike(p.ParcelNumber, $"%{q}%") ||
// //                 EF.Functions.ILike(p.SiteAddress, $"%{q}%") ||
// //                 p.Id.ToString() == q
// //             );

// //         var results = await parcelsQuery
// //             .Select(p => new ParcelSummaryDto(
// //                 p.Id,
// //                 p.ParcelNumber,
// //                 p.SiteAddress,
// //                 p.LandAreaSqFt,
// //                 p.Latitude,
// //                 p.Longitude,
// //                 p.Owner != null ? p.Owner.Name : null,
// //                 p.Jurisdiction != null ? p.Jurisdiction.Name : null,
// //                 _context.Assessments
// //                     .AsNoTracking()
// //                     .Where(a => a.ParcelId == p.Id)
// //                     .OrderByDescending(a => a.CreatedAt)
// //                     .Select(a => new AssessmentSnapshotDto(
// //                         a.TaxYear,
// //                         a.LandValue,
// //                         a.BuildingValue,
// //                         a.TotalAssessedValue,
// //                         null
// //                     ))
// //                     .FirstOrDefault()
// //             ))
// //             .ToListAsync();

// //         return Ok(results);
// //     }

// //     // ---------------------------------------------------------------------
// //     // PARCEL DETAIL
// //     // GET /api/Parcels/{id}
// //     // ---------------------------------------------------------------------
// //     [HttpGet("{id:guid}")]
// //     public async Task<ActionResult<ParcelDetailDto>> GetParcelById(Guid id)
// //     {
// //         var parcel = await _context.Parcels
// //             .AsNoTracking()
// //             .Include(p => p.Owner)
// //             .Include(p => p.Jurisdiction)
// //             .Where(p => p.Id == id)
// //             .Select(p => new ParcelDetailDto(
// //                 p.Id,
// //                 p.ParcelNumber,
// //                 p.SiteAddress,
// //                 p.LandAreaSqFt,
// //                 p.Latitude,
// //                 p.Longitude,
// //                 p.OwnerId,
// //                 p.Owner != null ? p.Owner.Name : null,
// //                 p.JurisdictionId,
// //                 p.Jurisdiction != null ? p.Jurisdiction.Name : null
// //             ))
// //             .FirstOrDefaultAsync();

// //         if (parcel == null) return NotFound($"Parcel {id} not found.");
// //         return Ok(parcel);
// //     }

// //     // ---------------------------------------------------------------------
// //     // ASSESSMENTS TAB
// //     // GET /api/Parcels/{id}/assessments
// //     // ---------------------------------------------------------------------
// //     [HttpGet("{id:guid}/assessments")]
// //     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
// //     {
// //         var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
// //         if (!parcelExists) return NotFound($"Parcel {id} not found.");

// //         var items = await _context.Assessments
// //             .AsNoTracking()
// //             .Where(a => a.ParcelId == id)
// //             .OrderByDescending(a => a.CreatedAt)
// //             .Select(a => new AssessmentDto(
// //                 a.Id,
// //                 a.TaxYear,
// //                 a.LandValue,
// //                 a.BuildingValue,
// //                 a.TotalAssessedValue,
// //                 null,
// //                 a.CreatedAt,
// //                 a.MarketValueEstimate
// //             ))
// //             .ToListAsync();

// //         return Ok(items);
// //     }

// //     // ---------------------------------------------------------------------
// //     // SALES TAB
// //     // GET /api/Parcels/{id}/sales
// //     // ---------------------------------------------------------------------
// //     [HttpGet("{id:guid}/sales")]
// //     public async Task<ActionResult<IEnumerable<SaleDto>>> GetSales(Guid id)
// //     {
// //         var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == id);
// //         if (!parcelExists) return NotFound($"Parcel {id} not found.");

// //         var latestAssessed = await _context.Assessments
// //             .AsNoTracking()
// //             .Where(a => a.ParcelId == id)
// //             .OrderByDescending(a => a.CreatedAt)
// //             .Select(a => (decimal?)a.TotalAssessedValue)
// //             .FirstOrDefaultAsync();

// //         var items = await _context.Sales
// //             .AsNoTracking()
// //             .Where(s => s.ParcelId == id)
// //             .OrderByDescending(s => s.SaleDate)
// //             .Select(s => new SaleDto(
// //                 s.Id,
// //                 DateOnly.FromDateTime(sale.SaleDate.UtcDateTime),
// //                 s.SalePrice,
// //                 (latestAssessed.HasValue && s.SalePrice != 0)
// //                     ? latestAssessed.Value / s.SalePrice
// //                     : 0
// //             ))
// //             .ToListAsync();

// //         return Ok(items);
// //     }

// //     // ---------------------------------------------------------------------
// //     // CREATE PARCEL
// //     // POST /api/Parcels
// //     // ---------------------------------------------------------------------
// //     [HttpPost]
// //     public async Task<ActionResult<ParcelDetailDto>> CreateParcel([FromBody] CreateParcelDto body)
// //     {
// //         if (body == null) return BadRequest("Body is required.");

// //         var parcelNumber = (body.ParcelNumber ?? "").Trim();
// //         var siteAddress = (body.SiteAddress ?? "").Trim();

// //         if (string.IsNullOrWhiteSpace(parcelNumber))
// //             return BadRequest("ParcelNumber is required.");

// //         if (string.IsNullOrWhiteSpace(siteAddress))
// //             return BadRequest("SiteAddress is required.");

// //         // Optional FK validation (recommended so you get clean 400s)
// //         if (body.OwnerId.HasValue)
// //         {
// //             var ownerExists = await _context.Owners.AnyAsync(o => o.Id == body.OwnerId.Value);
// //             if (!ownerExists) return BadRequest("OwnerId does not exist.");
// //         }

// //         if (body.JurisdictionId.HasValue)
// //         {
// //             var jurExists = await _context.Jurisdictions.AnyAsync(j => j.Id == body.JurisdictionId.Value);
// //             if (!jurExists) return BadRequest("JurisdictionId does not exist.");
// //         }

// //         var parcel = new Parcel
// //         {
// //             Id = Guid.NewGuid(),
// //             ParcelNumber = parcelNumber,
// //             SiteAddress = siteAddress,
// //             LandAreaSqFt = body.LandAreaSqFt,
// //             Latitude = body.Latitude,
// //             Longitude = body.Longitude,
// //             OwnerId = body.OwnerId,
// //             JurisdictionId = body.JurisdictionId
// //         };

// //         _context.Parcels.Add(parcel);
// //         await _context.SaveChangesAsync();

// //         // Return detail DTO with owner/jur names
// //         var dto = await _context.Parcels
// //             .AsNoTracking()
// //             .Include(p => p.Owner)
// //             .Include(p => p.Jurisdiction)
// //             .Where(p => p.Id == parcel.Id)
// //             .Select(p => new ParcelDetailDto(
// //                 p.Id,
// //                 p.ParcelNumber,
// //                 p.SiteAddress,
// //                 p.LandAreaSqFt,


// //                 //p.Latitude,
// //                 p.Latitude.HasValue ? (decimal?)p.Latitude.Value : null,
// //                 //p.Longitude,
// //                 p.Longitude.HasValue ? (decimal?)p.Longitude.Value : null,


// //                 p.OwnerId,
// //                 p.Owner != null ? p.Owner.Name : null,
// //                 p.JurisdictionId,
// //                 p.Jurisdiction != null ? p.Jurisdiction.Name : null
// //             ))
// //             .FirstAsync();

// //         return CreatedAtAction(nameof(GetParcelById), new { id = parcel.Id }, dto);
// //     }

// //     // ---------------------------------------------------------------------
// //     // DELETE PARCEL
// //     // DELETE /api/Parcels/{id}
// //     // ---------------------------------------------------------------------
// //     [HttpDelete("{id:guid}")]
// //     public async Task<IActionResult> DeleteParcel(Guid id)
// //     {
// //         var parcel = await _context.Parcels.FindAsync(id);
// //         if (parcel == null) return NotFound();

// //         _context.Parcels.Remove(parcel);
// //         await _context.SaveChangesAsync();

// //         return NoContent();
// //     }
// // }


// //////////////////////////////////////////////////
// // using Microsoft.AspNetCore.Mvc;
// // using Microsoft.EntityFrameworkCore;
// // using ParcelAssessmentService.Data;
// // using ParcelAssessmentService.Dto;
// // using ParcelAssessmentService.Models;

// // namespace ParcelAssessmentService.Controllers;

// // [ApiController]
// // [Route("api/[controller]")]
// // public class ParcelsController : ControllerBase
// // {
// //     private readonly ParcelAssessmentDbContext _context;

// //     public ParcelsController(ParcelAssessmentDbContext context)
// //     {
// //         _context = context;
// //     }

// //     // ---------------------------------------------------------------------
// //     // SEARCH (parcel list)
// //     // GET api/parcels/search?q=...
// //     // ---------------------------------------------------------------------
// //     [HttpGet("search")]
// //     public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> Search([FromQuery] string? q)
// //     {
// //         q = (q ?? string.Empty).Trim();

// //         var query = _context.Parcels
// //             .AsNoTracking()
// //             .Where(p =>
// //                 q == "" ||
// //                 p.ParcelNumber.Contains(q) ||
// //                 p.SiteAddress.Contains(q) ||
// //                 p.Id.ToString() == q
// //             );

// //         // NOTE:
// //         // Owner/Jurisdiction names are returned as null here because your DbContext
// //         // does not have Owners/Jurisdictions DbSets (per build error).
// //         // We can wire them later when those entities exist.
// //         var results = await query
// //             .Select(p => new ParcelSummaryDto(
// //                 p.Id,
// //                 p.ParcelNumber,
// //                 p.SiteAddress,
// //                 p.LandAreaSqFt,
// //                 p.Latitude,
// //                 p.Longitude,
// //                 null, // OwnerName (not available yet)
// //                 null, // JurisdictionName (not available yet)
// //                 _context.Assessments
// //                     .AsNoTracking()
// //                     .Where(a => a.ParcelId == p.Id)
// //                     .OrderByDescending(a => a.CreatedAt)
// //                     .Select(a => new AssessmentSnapshotDto(
// //                         a.TaxYear,
// //                         a.LandValue,
// //                         a.BuildingValue,
// //                         a.TotalAssessedValue,
// //                         null
// //                     ))
// //                     .FirstOrDefault()
// //             ))
// //             .ToListAsync();

// //         return Ok(results);
// //     }

// //     // ---------------------------------------------------------------------
// //     // PARCEL DETAIL (tab container)
// //     // GET api/parcels/{id}
// //     // ---------------------------------------------------------------------
// //     [HttpGet("{id:guid}")]
// //     public async Task<ActionResult<ParcelDetailDto>> GetParcelById(Guid id)
// //     {
// //         var parcel = await _context.Parcels
// //             .AsNoTracking()
// //             .Where(p => p.Id == id)
// //             .Select(p => new ParcelDetailDto(
// //                 p.Id,
// //                 p.ParcelNumber,
// //                 p.SiteAddress,
// //                 p.LandAreaSqFt,
// //                 p.Latitude,
// //                 p.Longitude,
// //                 p.OwnerId,
// //                 null, // Owner display name not available yet
// //                 p.JurisdictionId,
// //                 null  // Jurisdiction display name not available yet
// //             ))
// //             .FirstOrDefaultAsync();

// //         if (parcel == null) return NotFound($"Parcel {id} not found.");
// //         return Ok(parcel);
// //     }

// //     // ---------------------------------------------------------------------
// //     // ASSESSMENTS TAB
// //     // GET api/parcels/{id}/assessments
// //     // ---------------------------------------------------------------------
// //     [HttpGet("{id:guid}/assessments")]
// //     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetAssessments(Guid id)
// //     {
// //         var parcelExists = await _context.Parcels
// //             .AsNoTracking()
// //             .AnyAsync(p => p.Id == id);

// //         if (!parcelExists)
// //             return NotFound($"Parcel {id} not found.");

// //         var items = await _context.Assessments
// //             .AsNoTracking()
// //             .Where(a => a.ParcelId == id)
// //             .OrderByDescending(a => a.CreatedAt)
// //             .Select(a => new AssessmentDto(
// //                 a.Id,
// //                 a.TaxYear,
// //                 a.LandValue,
// //                 a.BuildingValue,
// //                 a.TotalAssessedValue,
// //                 null,
// //                 a.CreatedAt,
// //                 a.MarketValueEstimate
// //             ))
// //             .ToListAsync();

// //         return Ok(items);
// //     }

// //     // ---------------------------------------------------------------------
// //     // SALES TAB
// //     // GET api/parcels/{id}/sales
// //     // ---------------------------------------------------------------------
// //     [HttpGet("{id:guid}/sales")]
// //     public async Task<ActionResult<IEnumerable<SaleDto>>> GetSales(Guid id)
// //     {
// //         var parcelExists = await _context.Parcels
// //             .AsNoTracking()
// //             .AnyAsync(p => p.Id == id);

// //         if (!parcelExists)
// //             return NotFound($"Parcel {id} not found.");

// //         var latestAssessed = await _context.Assessments
// //             .AsNoTracking()
// //             .Where(a => a.ParcelId == id)
// //             .OrderByDescending(a => a.CreatedAt)
// //             .Select(a => (decimal?)a.TotalAssessedValue)
// //             .FirstOrDefaultAsync();

// //         var items = await _context.Sales
// //             .AsNoTracking()
// //             .Where(s => s.ParcelId == id)
// //             .OrderByDescending(s => s.SaleDate)
// //             .Select(s => new SaleDto(
// //                 s.Id,
// //                 DateOnly.FromDateTime(s.SaleDate),
// //                 s.SalePrice,
// //                 (latestAssessed.HasValue && s.SalePrice != 0)
// //                     ? latestAssessed.Value / s.SalePrice
// //                     : 0
// //             ))
// //             .ToListAsync();

// //         return Ok(items);
// //     }

// //     // ---------------------------------------------------------------------
// //     // CREATE PARCEL
// //     // POST api/parcels
// //     // ---------------------------------------------------------------------
// //     [HttpPost]
// //     public async Task<ActionResult<ParcelDetailDto>> CreateParcel([FromBody] Parcel parcel)
// //     {
// //         if (parcel == null) return BadRequest("Parcel body is required.");

// //         // Never accept nested navigation objects from Swagger body
// //         parcel.Owner = null;
// //         parcel.Jurisdiction = null;
// //         parcel.Assessments = new();
// //         parcel.Sales = new();

// //         if (parcel.Id == Guid.Empty)
// //             parcel.Id = Guid.NewGuid();

// //         _context.Parcels.Add(parcel);
// //         await _context.SaveChangesAsync();

// //         var dto = new ParcelDetailDto(
// //             parcel.Id,
// //             parcel.ParcelNumber,
// //             parcel.SiteAddress,
// //             parcel.LandAreaSqFt,
// //             parcel.Latitude,
// //             parcel.Longitude,
// //             parcel.OwnerId,
// //             null,
// //             parcel.JurisdictionId,
// //             null
// //         );

// //         return CreatedAtAction(nameof(GetParcelById), new { id = parcel.Id }, dto);
// //     }

// //     // ---------------------------------------------------------------------
// //     // DELETE PARCEL
// //     // DELETE api/parcels/{id}
// //     // ---------------------------------------------------------------------
// //     [HttpDelete("{id:guid}")]
// //     public async Task<IActionResult> DeleteParcel(Guid id)
// //     {
// //         var parcel = await _context.Parcels.FindAsync(id);
// //         if (parcel == null) return NotFound();

// //         _context.Parcels.Remove(parcel);
// //         await _context.SaveChangesAsync();

// //         return NoContent();
// //     }
// // }

