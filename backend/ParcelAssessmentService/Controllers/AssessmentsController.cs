using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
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
    [HttpGet("byParcel/{parcelId:guid}")]
    public async Task<ActionResult<IEnumerable<Assessment>>> GetByParcel(Guid parcelId)
    {
        var list = await _context.Assessments
            .Where(a => a.ParcelId == parcelId)
            .OrderByDescending(a => a.TaxYear)
            .ToListAsync();

        return Ok(list);
    }

    // POST: api/assessments
    [HttpPost]
    public async Task<ActionResult<Assessment>> CreateAssessment(Assessment assessment)
    {
        assessment.Id = Guid.NewGuid();
        assessment.CreatedAt = DateTime.UtcNow;
        _context.Assessments.Add(assessment);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetByParcel), new { parcelId = assessment.ParcelId }, assessment);
    }
}
