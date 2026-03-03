using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Dto;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AssessmentsController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;

    public AssessmentsController(ParcelAssessmentDbContext context)
    {
        _context = context;
    }

    // ---------------------------------------------------------------------
    // GET /api/Assessments/byParcel/{parcelId}
    // ---------------------------------------------------------------------
    [HttpGet("byParcel/{parcelId:guid}")]
    public async Task<ActionResult<IEnumerable<AssessmentDto>>> ByParcel(Guid parcelId)
    {
        if (parcelId == Guid.Empty)
            return BadRequest("parcelId is required.");

        var exists = await _context.Parcels
            .AsNoTracking()
            .AnyAsync(p => p.Id == parcelId);

        if (!exists)
            return NotFound($"Parcel {parcelId} not found.");

        var items = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == parcelId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AssessmentDto(
                a.Id,
                a.TaxYear,
                a.LandValue,
                a.BuildingValue,
                a.TotalAssessedValue,
                null, // Notes (not stored on entity in your model)
                a.CreatedAt,
                a.MarketValueEstimate
            ))
            .ToListAsync();

        return Ok(items);
    }

    // ---------------------------------------------------------------------
    // POST /api/Assessments
    // ---------------------------------------------------------------------
    [HttpPost]
    public async Task<ActionResult<AssessmentDto>> Create([FromBody] CreateAssessmentDto body)
    {
        if (body == null)
            return BadRequest("Body is required.");

        if (body.ParcelId == Guid.Empty)
            return BadRequest("ParcelId is required.");

        // Light validation (adjust rules as needed)
        if (body.TaxYear < 1800 || body.TaxYear > DateTime.UtcNow.Year + 2)
            return BadRequest("TaxYear is out of range.");

        if (body.LandValue < 0 || body.BuildingValue < 0)
            return BadRequest("LandValue and BuildingValue must be non-negative.");

        var parcelExists = await _context.Parcels
            .AsNoTracking()
            .AnyAsync(p => p.Id == body.ParcelId);

        if (!parcelExists)
            return NotFound($"Parcel {body.ParcelId} not found.");

        var assessment = new Assessment
        {
            Id = Guid.NewGuid(),
            ParcelId = body.ParcelId,
            TaxYear = body.TaxYear,
            LandValue = body.LandValue,
            BuildingValue = body.BuildingValue,
            MarketValueEstimate = body.MarketValueEstimate,
            CreatedAt = DateTime.UtcNow
        };

        _context.Assessments.Add(assessment);
        await _context.SaveChangesAsync();

        var dto = new AssessmentDto(
            assessment.Id,
            assessment.TaxYear,
            assessment.LandValue,
            assessment.BuildingValue,
            assessment.TotalAssessedValue,
            null,
            assessment.CreatedAt,
            assessment.MarketValueEstimate
        );

        // Returns 201 + Location header for the parcel assessments list endpoint
        return CreatedAtAction(nameof(ByParcel), new { parcelId = assessment.ParcelId }, dto);
    }
}
