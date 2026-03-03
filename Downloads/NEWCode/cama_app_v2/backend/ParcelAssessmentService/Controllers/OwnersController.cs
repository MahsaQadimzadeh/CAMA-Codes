using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Dto;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OwnersController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;
    public OwnersController(ParcelAssessmentDbContext context) => _context = context;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Owner>>> GetAll()
        => Ok(await _context.Owners.AsNoTracking().OrderBy(o => o.Name).ToListAsync());

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Owner>> GetById(Guid id)
    {
        var o = await _context.Owners.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        return o == null ? NotFound() : Ok(o);
    }

    [HttpPost]
    public async Task<ActionResult<Owner>> Create([FromBody] CreateOwnerDto body)
    {
        if (body == null) return BadRequest("Body is required.");

        var owner = new Owner
        {
            Id = Guid.NewGuid(),
            Name = body.Name.Trim(),
            MailingAddress = string.IsNullOrWhiteSpace(body.MailingAddress) ? null : body.MailingAddress.Trim()
        };

        _context.Owners.Add(owner);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = owner.Id }, owner);
    }
}
