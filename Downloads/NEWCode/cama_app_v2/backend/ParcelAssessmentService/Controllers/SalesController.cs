using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Dto;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SalesController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;

    public SalesController(ParcelAssessmentDbContext context)
    {
        _context = context;
    }

    // ---------------------------------------------------------------------
    // GET /api/Sales?parcelId=...
    // ---------------------------------------------------------------------
    [HttpGet]
    public async Task<ActionResult<IEnumerable<SaleDto>>> GetByParcel([FromQuery] Guid parcelId)
    {
        if (parcelId == Guid.Empty)
            return BadRequest("parcelId is required.");

        var parcelExists = await _context.Parcels
            .AsNoTracking()
            .AnyAsync(p => p.Id == parcelId);

        if (!parcelExists)
            return NotFound($"Parcel {parcelId} not found.");

        // Latest assessed value for this parcel (used to compute ratio)
        var latestAssessed = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == parcelId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => (decimal?)a.TotalAssessedValue)
            .FirstOrDefaultAsync();

        var items = await _context.Sales
            .AsNoTracking()
            .Where(s => s.ParcelId == parcelId)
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

    // ---------------------------------------------------------------------
    // POST /api/Sales
    // ---------------------------------------------------------------------
    [HttpPost]
    public async Task<ActionResult<SaleDto>> Create([FromBody] CreateSaleDto body)
    {
        if (body == null)
            return BadRequest("Body is required.");

        if (body.ParcelId == Guid.Empty)
            return BadRequest("ParcelId is required.");

        if (body.SalePrice <= 0)
            return BadRequest("SalePrice must be greater than 0.");

        // IsArmsLength is required by DB. With bool, default is false, but we still
        // validate it's provided if you want stricter behaviour.
        // If you want to force explicit input, make IsArmsLength nullable bool? in DTO.
        // For now, we accept false as a valid value.

        var parcelExists = await _context.Parcels
            .AsNoTracking()
            .AnyAsync(p => p.Id == body.ParcelId);

        if (!parcelExists)
            return NotFound($"Parcel {body.ParcelId} not found.");

        var sale = new Sale
        {
            Id = Guid.NewGuid(),
            ParcelId = body.ParcelId,
            SaleDate = body.SaleDate,
            SalePrice = body.SalePrice,
            IsArmsLength = body.IsArmsLength // ✅ FIX
        };

        _context.Sales.Add(sale);
        await _context.SaveChangesAsync();

        // Compute ratio for response
        var latestAssessed = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == sale.ParcelId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => (decimal?)a.TotalAssessedValue)
            .FirstOrDefaultAsync();

        var ratio = (latestAssessed.HasValue && sale.SalePrice != 0)
            ? latestAssessed.Value / sale.SalePrice
            : 0;

        var dto = new SaleDto(
            sale.Id,
            sale.SaleDate,
            sale.SalePrice,
            ratio
        );

        return CreatedAtAction(nameof(GetByParcel), new { parcelId = sale.ParcelId }, dto);
    }
}
