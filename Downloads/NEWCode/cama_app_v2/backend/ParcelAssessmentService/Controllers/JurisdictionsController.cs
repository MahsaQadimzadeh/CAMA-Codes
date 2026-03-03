using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Dto;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class JurisdictionsController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;
    public JurisdictionsController(ParcelAssessmentDbContext context) => _context = context;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Jurisdiction>>> GetAll()
        => Ok(await _context.Jurisdictions.AsNoTracking().OrderBy(j => j.Name).ToListAsync());

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Jurisdiction>> GetById(Guid id)
    {
        var j = await _context.Jurisdictions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        return j == null ? NotFound() : Ok(j);
    }

    [HttpPost]
    public async Task<ActionResult<Jurisdiction>> Create([FromBody] CreateJurisdictionDto body)
    {
        if (body == null) return BadRequest("Body is required.");

        var j = new Jurisdiction
        {
            Id = Guid.NewGuid(),
            Name = body.Name.Trim(),
            Code = string.IsNullOrWhiteSpace(body.Code) ? null : body.Code.Trim()
        };

        _context.Jurisdictions.Add(j);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = j.Id }, j);
    }
}
