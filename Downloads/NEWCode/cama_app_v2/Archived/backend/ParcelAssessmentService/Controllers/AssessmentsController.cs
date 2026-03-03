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

    // GET api/assessments/byParcel/{parcelId}
    [HttpGet("byParcel/{parcelId:guid}")]
    public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetByParcel(Guid parcelId)
    {
        var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == parcelId);
        if (!parcelExists) return NotFound($"Parcel {parcelId} not found.");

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
                null,
                a.CreatedAt,
                a.MarketValueEstimate
            ))
            .ToListAsync();

        return Ok(items);
    }

    // POST api/assessments
    [HttpPost]
    public async Task<ActionResult<AssessmentDto>> Create([FromBody] CreateAssessmentDto body)
    {
        // Model validation happens automatically because of [ApiController],
        // but keeping this guard makes debugging easier.
        if (body == null) return BadRequest("Body is required.");

        var parcelExists = await _context.Parcels.AnyAsync(p => p.Id == body.ParcelId);
        if (!parcelExists) return BadRequest("ParcelId does not exist.");

        var assessment = new Assessment
        {
            Id = Guid.NewGuid(),
            ParcelId = body.ParcelId,
            TaxYear = body.TaxYear,
            LandValue = body.LandValue,
            BuildingValue = body.BuildingValue,
            MarketValueEstimate = body.MarketValueEstimate,
            CreatedAt = DateTime.UtcNow,
            Parcel = null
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

        return CreatedAtAction(nameof(GetById), new { id = assessment.Id }, dto);
    }

    // GET api/assessments/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AssessmentDto>> GetById(Guid id)
    {
        var dto = await _context.Assessments
            .AsNoTracking()
            .Where(x => x.Id == id)
            .Select(x => new AssessmentDto(
                x.Id,
                x.TaxYear,
                x.LandValue,
                x.BuildingValue,
                x.TotalAssessedValue,
                null,
                x.CreatedAt,
                x.MarketValueEstimate
            ))
            .FirstOrDefaultAsync();

        if (dto == null) return NotFound();
        return Ok(dto);
    }
}




// // backend/ParcelAssessmentService/Controllers/AssessmentsController.cs
// using Microsoft.AspNetCore.Mvc;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using ParcelAssessmentService.Dto;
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

//     // GET api/assessments/byParcel/{parcelId}
//     [HttpGet("byParcel/{parcelId:guid}")]
//     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetByParcel(Guid parcelId)
//     {
//         var parcelExists = await _context.Parcels.AsNoTracking().AnyAsync(p => p.Id == parcelId);
//         if (!parcelExists) return NotFound($"Parcel {parcelId} not found.");

//         var items = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == parcelId)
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

//     // POST api/assessments
//     [HttpPost]
//     public async Task<ActionResult<AssessmentDto>> Create([FromBody] CreateAssessmentDto body)
//     {
//         if (body == null) return BadRequest("Body is required.");

//         var parcelExists = await _context.Parcels.AnyAsync(p => p.Id == body.ParcelId);
//         if (!parcelExists) return BadRequest("ParcelId does not exist.");

//         var assessment = new Assessment
//         {
//             Id = Guid.NewGuid(),
//             ParcelId = body.ParcelId,
//             TaxYear = body.TaxYear,
//             LandValue = body.LandValue,
//             BuildingValue = body.BuildingValue,
//             MarketValueEstimate = body.MarketValueEstimate,
//             CreatedAt = body.CreatedAt ?? DateTime.UtcNow
//         };

//         _context.Assessments.Add(assessment);
//         await _context.SaveChangesAsync();

//         var dto = new AssessmentDto(
//             assessment.Id,
//             assessment.TaxYear,
//             assessment.LandValue,
//             assessment.BuildingValue,
//             assessment.TotalAssessedValue,
//             null,
//             assessment.CreatedAt,
//             assessment.MarketValueEstimate
//         );

//         return CreatedAtAction(nameof(GetById), new { id = assessment.Id }, dto);
//     }

//     // GET api/assessments/{id}
//     [HttpGet("{id:guid}")]
//     public async Task<ActionResult<AssessmentDto>> GetById(Guid id)
//     {
//         var dto = await _context.Assessments
//             .AsNoTracking()
//             .Where(x => x.Id == id)
//             .Select(x => new AssessmentDto(
//                 x.Id,
//                 x.TaxYear,
//                 x.LandValue,
//                 x.BuildingValue,
//                 x.TotalAssessedValue,
//                 null,
//                 x.CreatedAt,
//                 x.MarketValueEstimate
//             ))
//             .FirstOrDefaultAsync();

//         if (dto == null) return NotFound();
//         return Ok(dto);
//     }
// }
