using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class JurisdictionsController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;

    public JurisdictionsController(ParcelAssessmentDbContext context)
    {
        _context = context;
    }

    // GET api/jurisdictions/search?q=...
    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<Jurisdiction>>> Search([FromQuery] string? q)
    {
        q = (q ?? string.Empty).Trim();

        var items = await _context.Jurisdictions
            .AsNoTracking()
            .Where(j =>
                q == "" ||
                j.Name.Contains(q) ||
                (j.Code != null && j.Code.Contains(q))
            )
            .OrderBy(j => j.Name)
            .Take(50)
            .ToListAsync();

        return Ok(items);
    }

    // GET api/jurisdictions/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Jurisdiction>> GetById(Guid id)
    {
        var item = await _context.Jurisdictions.AsNoTracking().FirstOrDefaultAsync(j => j.Id == id);
        if (item == null) return NotFound($"Jurisdiction {id} not found.");
        return Ok(item);
    }

    // POST api/jurisdictions
    [HttpPost]
    public async Task<ActionResult<Jurisdiction>> Create([FromBody] Jurisdiction jurisdiction)
    {
        if (jurisdiction == null) return BadRequest("Body is required.");

        // never accept nested parcels
        jurisdiction.Parcels = new List<Parcel>();

        if (jurisdiction.Id == Guid.Empty)
            jurisdiction.Id = Guid.NewGuid();

        _context.Jurisdictions.Add(jurisdiction);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = jurisdiction.Id }, jurisdiction);
    }
}
