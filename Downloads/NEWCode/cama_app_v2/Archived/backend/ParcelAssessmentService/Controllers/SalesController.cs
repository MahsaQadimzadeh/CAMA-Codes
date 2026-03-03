// backend/ParcelAssessmentService/Controllers/SalesController.cs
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

    // GET api/sales/by-parcel/{parcelId}
    [HttpGet("by-parcel/{parcelId:guid}")]
    public async Task<ActionResult<IEnumerable<SaleDto>>> GetByParcel(Guid parcelId)
    {
        var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == parcelId);
        if (!parcelExists) return NotFound($"Parcel {parcelId} not found.");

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
                // If your SaleDate is DateTimeOffset, this will work:
                DateOnly.FromDateTime(s.SaleDate.UtcDateTime),
                s.SalePrice,
                (latestAssessed.HasValue && s.SalePrice != 0)
                    ? latestAssessed.Value / s.SalePrice
                    : 0
            ))
            .ToListAsync();

        return Ok(items);
    }

    // GET api/sales/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<SaleDto>> GetById(Guid id)
    {
        var sale = await _context.Sales.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id);
        if (sale == null) return NotFound();

        var latestAssessed = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == sale.ParcelId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => (decimal?)a.TotalAssessedValue)
            .FirstOrDefaultAsync();

        var dto = new SaleDto(
            sale.Id,
            DateOnly.FromDateTime(sale.SaleDate.UtcDateTime),
            sale.SalePrice,
            (latestAssessed.HasValue && sale.SalePrice != 0)
                ? latestAssessed.Value / sale.SalePrice
                : 0
        );

        return Ok(dto);
    }

    // POST api/sales
    [HttpPost]
    public async Task<ActionResult<SaleDto>> Create([FromBody] CreateSaleDto body)
    {
        if (body == null) return BadRequest("Body is required.");

        // Let data annotations run (required fields, etc.)
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var parcelExists = await _context.Parcels.AnyAsync(p => p.Id == body.ParcelId);
        if (!parcelExists) return BadRequest("ParcelId does not exist.");

        // Map ALL required DB columns (IsArmsLength is NOT NULL in Postgres)
        var sale = new Sale
        {
            Id = Guid.NewGuid(),
            ParcelId = body.ParcelId,
            SaleDate = body.SaleDate,
            SalePrice = body.SalePrice,
            IsArmsLength = body.IsArmsLength,

            // These exist in your DB and are nullable, so map them if present in DTO
            BuyerName = body.BuyerName,
            SellerName = body.SellerName,
            InstrumentType = body.InstrumentType
        };

        _context.Sales.Add(sale);
        await _context.SaveChangesAsync();

        var latestAssessed = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == sale.ParcelId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => (decimal?)a.TotalAssessedValue)
            .FirstOrDefaultAsync();

        var dto = new SaleDto(
            sale.Id,
            DateOnly.FromDateTime(sale.SaleDate.UtcDateTime),
            sale.SalePrice,
            (latestAssessed.HasValue && sale.SalePrice != 0)
                ? latestAssessed.Value / sale.SalePrice
                : 0
        );

        return CreatedAtAction(nameof(GetById), new { id = sale.Id }, dto);
    }
}
