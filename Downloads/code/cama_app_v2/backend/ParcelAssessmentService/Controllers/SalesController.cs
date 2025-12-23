using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;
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

    // POST: api/sales/import
    // Accepts a JSON array of sales records, e.g. from a CSV ETL
    [HttpPost("import")]
    public async Task<ActionResult<int>> ImportSales([FromBody] List<Sale> sales)
    {
        foreach (var sale in sales)
        {
            if (sale.Id == Guid.Empty)
                sale.Id = Guid.NewGuid();
        }

        await _context.Sales.AddRangeAsync(sales);
        var count = await _context.SaveChangesAsync();
        return Ok(count);
    }

    // GET: api/sales/ratio-study?taxYear=2024
    // Very simple ratio study: median SalePrice / TotalAssessedValue for the year
    [HttpGet("ratio-study")]
    public async Task<ActionResult<object>> GetRatioStudy([FromQuery] int taxYear)
    {
        var query = from s in _context.Sales
                    join a in _context.Assessments on s.ParcelId equals a.ParcelId
                    where a.TaxYear == taxYear && a.TotalAssessedValue > 0 && s.SalePrice > 0
                    select new
                    {
                        Ratio = s.SalePrice / a.TotalAssessedValue
                    };

        var ratios = await query.ToListAsync();
        if (!ratios.Any())
        {
            return Ok(new { taxYear, count = 0, medianRatio = (decimal?)null });
        }

        var ordered = ratios.Select(r => r.Ratio).OrderBy(x => x).ToList();
        decimal median;
        int n = ordered.Count;
        if (n % 2 == 1)
        {
            median = ordered[n / 2];
        }
        else
        {
            median = (ordered[(n / 2) - 1] + ordered[n / 2]) / 2m;
        }

        return Ok(new
        {
            taxYear,
            count = n,
            medianRatio = median
        });
    }
}
