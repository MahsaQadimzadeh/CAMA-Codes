using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OwnersController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;

    public OwnersController(ParcelAssessmentDbContext context)
    {
        _context = context;
    }

    // GET api/owners/search?q=...
    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<Owner>>> Search([FromQuery] string? q)
    {
        q = (q ?? string.Empty).Trim();

        var owners = await _context.Owners
            .AsNoTracking()
            .Where(o => q == "" || o.Name.Contains(q))
            .OrderBy(o => o.Name)
            .Take(50)
            .ToListAsync();

        return Ok(owners);
    }

    // GET api/owners/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<Owner>> GetById(Guid id)
    {
        var owner = await _context.Owners.AsNoTracking().FirstOrDefaultAsync(o => o.Id == id);
        if (owner == null) return NotFound($"Owner {id} not found.");
        return Ok(owner);
    }

    // POST api/owners
    [HttpPost]
    public async Task<ActionResult<Owner>> Create([FromBody] Owner owner)
    {
        if (owner == null) return BadRequest("Body is required.");

        // never accept nested parcels from Swagger
        owner.Parcels = new List<Parcel>();

        if (owner.Id == Guid.Empty)
            owner.Id = Guid.NewGuid();

        _context.Owners.Add(owner);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = owner.Id }, owner);
    }
}









//////////////////////////////////////////////////////////////
// // backend/ParcelAssessmentService/Controllers/OwnersController.cs
// using Microsoft.AspNetCore.Mvc;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using ParcelAssessmentService.Dto;
// using ParcelAssessmentService.Models;

// namespace ParcelAssessmentService.Controllers;

// [ApiController]
// [Route("api/[controller]")]
// public class OwnersController : ControllerBase
// {
//     private readonly ParcelAssessmentDbContext _context;

//     public OwnersController(ParcelAssessmentDbContext context)
//     {
//         _context = context;
//     }

//     [HttpGet]
//     public async Task<ActionResult<IEnumerable<OwnerDto>>> GetAll()
//     {
//         var items = await _context.Owners
//             .AsNoTracking()
//             .OrderBy(o => o.Name)
//             .Select(o => new OwnerDto(o.Id, o.Name, o.MailingAddress))
//             .ToListAsync();

//         return Ok(items);
//     }

//     [HttpGet("{id:guid}")]
//     public async Task<ActionResult<OwnerDto>> GetById(Guid id)
//     {
//         var item = await _context.Owners
//             .AsNoTracking()
//             .Where(o => o.Id == id)
//             .Select(o => new OwnerDto(o.Id, o.Name, o.MailingAddress))
//             .FirstOrDefaultAsync();

//         if (item == null) return NotFound();
//         return Ok(item);
//     }

//     [HttpPost]
//     public async Task<ActionResult<OwnerDto>> Create([FromBody] CreateOwnerDto body)
//     {
//         if (body == null) return BadRequest("Body is required.");
//         if (string.IsNullOrWhiteSpace(body.Name)) return BadRequest("Name is required.");

//         var owner = new Owner
//         {
//             Id = Guid.NewGuid(),
//             Name = body.Name.Trim(),
//             MailingAddress = string.IsNullOrWhiteSpace(body.MailingAddress) ? null : body.MailingAddress.Trim()
//         };

//         _context.Owners.Add(owner);
//         await _context.SaveChangesAsync();

//         var dto = new OwnerDto(owner.Id, owner.Name, owner.MailingAddress);
//         return CreatedAtAction(nameof(GetById), new { id = owner.Id }, dto);
//     }
// }
