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

    // GET: api/assessments/byParcel/{parcelId}
    // ✅ Return DTOs (NOT EF entities) to avoid cycles
    [HttpGet("byParcel/{parcelId:guid}")]
    public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetByParcel(Guid parcelId)
    {
        var exists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == parcelId);
        if (!exists) return NotFound($"Parcel {parcelId} not found.");

        var list = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == parcelId)
            .OrderByDescending(a => a.TaxYear)
            .ThenByDescending(a => a.CreatedAt)
            .Select(a => new AssessmentDto(
                a.Id,
                a.TaxYear,
                a.LandValue,
                a.BuildingValue,
                a.LandValue + a.BuildingValue,
                null
            ))
            .ToListAsync();

        return Ok(list);
    }

    // POST: api/assessments
    // ✅ Accept a request model, return DTO
    [HttpPost]
    public async Task<ActionResult<AssessmentDto>> CreateAssessment([FromBody] AssessmentCreateRequest req)
    {
        // Validate parcel exists so we don't create orphan assessments
        var exists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == req.ParcelId);
        if (!exists) return NotFound($"Parcel {req.ParcelId} not found.");

        var assessment = new Assessment
        {
            Id = Guid.NewGuid(),
            ParcelId = req.ParcelId,
            TaxYear = req.TaxYear,
            LandValue = req.LandValue,
            BuildingValue = req.BuildingValue,
            MarketValueEstimate = req.MarketValueEstimate,
            CreatedAt = DateTime.UtcNow
        };

        _context.Assessments.Add(assessment);
        await _context.SaveChangesAsync();

        var dto = new AssessmentDto(
            assessment.Id,
            assessment.TaxYear,
            assessment.LandValue,
            assessment.BuildingValue,
            assessment.LandValue + assessment.BuildingValue,
            null
        );

        return CreatedAtAction(nameof(GetByParcel), new { parcelId = assessment.ParcelId }, dto);
    }
}

// ✅ Request model for POST to avoid binding full EF entity (and navigation props)
public record AssessmentCreateRequest(
    Guid ParcelId,
    int TaxYear,
    decimal LandValue,
    decimal BuildingValue,
    decimal? MarketValueEstimate
);





///////////////////////////////////////////////////////
// using Microsoft.AspNetCore.Mvc;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using ParcelAssessmentService.Models;

// namespace ParcelAssessmentService.Controllers;

// [ApiController]
// [Route("api/[controller]")]
// public class AssessmentsController : ControllerBase
// {
//     private readonly ParcelAssessmentDbContext _context;

//     public AssessmentsController(ParcelAssessmentDbContext context)
//     {
//         _context = context;
//     }

//     // GET: api/assessments/byParcel/{parcelId}
//     [HttpGet("byParcel/{parcelId:guid}")]
//     public async Task<ActionResult<IEnumerable<Assessment>>> GetByParcel(Guid parcelId)
//     {
//         var list = await _context.Assessments
//             .Where(a => a.ParcelId == parcelId)
//             .OrderByDescending(a => a.TaxYear)
//             .ToListAsync();

//         return Ok(list);
//     }

//     // POST: api/assessments
//     [HttpPost]
//     public async Task<ActionResult<Assessment>> CreateAssessment(Assessment assessment)
//     {
//         assessment.Id = Guid.NewGuid();
//         assessment.CreatedAt = DateTime.UtcNow;
//         _context.Assessments.Add(assessment);
//         await _context.SaveChangesAsync();

//         return CreatedAtAction(nameof(GetByParcel), new { parcelId = assessment.ParcelId }, assessment);
//     }
// }
