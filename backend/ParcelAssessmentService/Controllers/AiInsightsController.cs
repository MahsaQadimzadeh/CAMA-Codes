// using Microsoft.AspNetCore.Mvc;
// using ParcelAssessmentService.Dto;
// using ParcelAssessmentService.Services;

// namespace ParcelAssessmentService.Controllers;

// [ApiController]
// [Route("api/parcels/{parcelId:guid}/ai-insights")]
// public class AiInsightsController : ControllerBase
// {
//     private readonly AiInsightService _aiInsightService;

//     public AiInsightsController(AiInsightService aiInsightService)
//     {
//         _aiInsightService = aiInsightService;
//     }

//     [HttpGet]
//     public async Task<ActionResult<AiInsightDto>> GetInsights(Guid parcelId)
//     {
//         var insight = await _aiInsightService.GetInsightsForParcelAsync(parcelId);

//         if (insight == null)
//         {
//             return NotFound();
//         }

//         return Ok(insight);
//     }
// }

using Microsoft.AspNetCore.Mvc;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AiInsightsController : ControllerBase
{
    // Temporary stub – AI insights not implemented in this build
    [HttpGet]
    public IActionResult Get()
    {
        return NotFound("AI insights are not implemented in this build.");
    }
}

