// backend/ParcelAssessmentService/Controllers/ParcelsController.cs

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using ParcelAssessmentService.Data;
using ParcelAssessmentService.Dto;
using ParcelAssessmentService.Models;

namespace ParcelAssessmentService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParcelsController : ControllerBase
{
    private readonly ParcelAssessmentDbContext _context;
    private readonly GeometryFactory _geometryFactory;

    public ParcelsController(ParcelAssessmentDbContext context)
    {
        _context = context;
        _geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
    }

    // GET: api/parcels?query=123 Main
    // Returns ParcelSummaryDto with LatestAssessment so the frontend can show latest land/building/assessed.
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> SearchParcels([FromQuery] string? query)
    {
        var q = _context.Parcels
            .AsNoTracking()
            .Include(p => p.Owner)
            .Include(p => p.Jurisdiction)
            .Include(p => p.Assessments)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query))
        {
            var trimmed = query.Trim().ToLowerInvariant();

            q = q.Where(p =>
                p.ParcelNumber.ToLower().Contains(trimmed) ||
                p.SiteAddress.ToLower().Contains(trimmed) ||
                p.Id.ToString().ToLower() == trimmed
            );
        }

        var parcels = await q
            .OrderBy(p => p.ParcelNumber)
            .Take(200)
            .ToListAsync();

        var results = parcels.Select(p =>
        {
            var latest = p.Assessments
                .OrderByDescending(a => a.CreatedAt) // newest assessment first
                .FirstOrDefault();

            AssessmentSnapshotDto? latestDto = null;

            if (latest != null)
            {
                latestDto = new AssessmentSnapshotDto(
                    latest.TaxYear,
                    latest.LandValue,
                    latest.BuildingValue,
                    latest.LandValue + latest.BuildingValue,
                    null
                );
            }

            return new ParcelSummaryDto(
                p.Id,
                p.ParcelNumber,
                p.SiteAddress,
                (double)p.LandAreaSqFt, // model is decimal, DTO expects number (double)
                p.Latitude,
                p.Longitude,
                p.Owner?.Name,
                p.Jurisdiction?.Name,
                latestDto
            );
        });

        return Ok(results);
    }

    // GET: api/parcels/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ParcelDetailDto>> GetParcel(Guid id)
    {
        var parcel = await _context.Parcels
            .AsNoTracking()
            .Include(p => p.Owner)
            .Include(p => p.Jurisdiction)
            .Include(p => p.Assessments)
            .Include(p => p.Sales)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (parcel == null) return NotFound();

        var assessments = parcel.Assessments
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AssessmentDto(
                a.Id,
                a.TaxYear,
                a.LandValue,
                a.BuildingValue,
                a.LandValue + a.BuildingValue,
                null
            ))
            .ToList();

        var sales = parcel.Sales
            .OrderByDescending(s => s.SaleDate)
            .Select(s => new SaleDto(
                s.Id,
                DateOnly.FromDateTime(s.SaleDate),
                s.SalePrice,
                0m // keep 0 for now unless you want to compute sales ratio here
            ))
            .ToList();

        var dto = new ParcelDetailDto(
            parcel.Id,
            parcel.ParcelNumber,
            parcel.SiteAddress,
            parcel.LandAreaSqFt,
            parcel.Latitude,
            parcel.Longitude,
            parcel.OwnerId,
            parcel.Owner?.Name,
            parcel.JurisdictionId,
            parcel.Jurisdiction?.Name,
            assessments,
            sales
        );

        return Ok(dto);
    }

    // GET: api/parcels/byExtent?minX=-75.2&minY=39.9&maxX=-75.0&maxY=40.1
    [HttpGet("byExtent")]
    public async Task<ActionResult<IEnumerable<Parcel>>> GetByExtent(
        [FromQuery] double minX,
        [FromQuery] double minY,
        [FromQuery] double maxX,
        [FromQuery] double maxY)
    {
        var envelope = _geometryFactory.ToGeometry(new Envelope(minX, maxX, minY, maxY));

        var parcels = await _context.Parcels
            .AsNoTracking()
            .Include(p => p.Owner)
            .Include(p => p.Jurisdiction)
            .Where(p => p.Geometry != null && p.Geometry.Intersects(envelope))
            .Take(500)
            .ToListAsync();

        return Ok(parcels);
    }

    // POST: api/parcels
    [HttpPost]
    public async Task<ActionResult<Parcel>> CreateParcel([FromBody] Parcel parcel)
    {
        parcel.Id = Guid.NewGuid();
        _context.Parcels.Add(parcel);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetParcel), new { id = parcel.Id }, parcel);
    }

    // PUT: api/parcels/{id}
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateParcel(Guid id, [FromBody] Parcel updated)
    {
        var parcel = await _context.Parcels.FindAsync(id);
        if (parcel == null) return NotFound();

        parcel.ParcelNumber = updated.ParcelNumber;
        parcel.SiteAddress = updated.SiteAddress;
        parcel.LandAreaSqFt = updated.LandAreaSqFt;
        parcel.Latitude = updated.Latitude;
        parcel.Longitude = updated.Longitude;
        parcel.OwnerId = updated.OwnerId;
        parcel.JurisdictionId = updated.JurisdictionId;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    // DELETE: api/parcels/{id}
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteParcel(Guid id)
    {
        var parcel = await _context.Parcels
            .Include(p => p.Assessments)
            .Include(p => p.Sales)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (parcel == null) return NotFound();

        _context.Assessments.RemoveRange(parcel.Assessments);
        _context.Sales.RemoveRange(parcel.Sales);
        _context.Parcels.Remove(parcel);

        await _context.SaveChangesAsync();
        return NoContent();
    }

    // ----------------------------------------------------------------------
    // PLAN B SUPPORT: your frontend calls GET /api/assessments/byParcel/{parcelId}
    // Add this route here so it works even if you don't have an AssessmentsController.
    // ----------------------------------------------------------------------
    [HttpGet("/api/assessments/byParcel/{parcelId:guid}")]
    public async Task<ActionResult<IEnumerable<Assessment>>> GetAssessmentsByParcel(Guid parcelId)
    {
        // return raw Assessment model to match your frontend Assessment type
        var list = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ParcelId == parcelId)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();

        return Ok(list);
    }
}


/////////////////////////////////////////////////////
// import { useState } from "react";
// import {
//   searchParcels,
//   deleteParcel,
//   getParcelAssessments,
//   ParcelSummaryDto,
//   AssessmentDto,
// } from "../api/client";

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [results, setResults] = useState<ParcelSummaryDto[]>([]);

//   // parcelId -> assessments[]
//   const [assessmentsById, setAssessmentsById] = useState<Record<string, AssessmentDto[]>>({});
//   const [openRow, setOpenRow] = useState<string | null>(null);
//   const [rowLoading, setRowLoading] = useState<string | null>(null);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError(null);

//     const trimmed = query.trim();
//     if (!trimmed) {
//       setError("Please enter a parcel number, address, or ID.");
//       return;
//     }

//     try {
//       setLoading(true);
//       const data = await searchParcels(trimmed);

//       if (!data || data.length === 0) {
//         setResults([]);
//         setAssessmentsById({});
//         setOpenRow(null);
//         setError("No parcels found for that query.");
//       } else {
//         setResults(data);
//         setAssessmentsById({});
//         setOpenRow(null);
//       }
//     } catch (err: any) {
//       setError(err.message ?? "Unexpected error contacting the API.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = async (id: string) => {
//     if (!window.confirm("Delete this parcel (and its assessments)?")) return;

//     try {
//       await deleteParcel(id);
//       setResults((cur) => cur.filter((p) => p.id !== id));
//       setAssessmentsById((cur) => {
//         const copy = { ...cur };
//         delete copy[id];
//         return copy;
//       });
//       if (openRow === id) setOpenRow(null);
//     } catch (err: any) {
//       alert(err.message ?? "Failed to delete parcel.");
//     }
//   };

//   const toggleAssessments = async (parcelId: string) => {
//     // collapse if already open
//     if (openRow === parcelId) {
//       setOpenRow(null);
//       return;
//     }

//     setOpenRow(parcelId);

//     // already fetched
//     if (assessmentsById[parcelId]) return;

//     try {
//       setRowLoading(parcelId);
//       const assessments = await getParcelAssessments(parcelId);
//       setAssessmentsById((cur) => ({ ...cur, [parcelId]: assessments }));
//     } catch (err: any) {
//       setError(err.message ?? "Failed to load assessments.");
//       setAssessmentsById((cur) => ({ ...cur, [parcelId]: [] }));
//     } finally {
//       setRowLoading(null);
//     }
//   };

//   const fmtMoney = (n: number) => `$${Number(n ?? 0).toLocaleString()}`;

//   // ----- shared styles -----
//   const page: React.CSSProperties = {
//     maxWidth: 1100,
//     margin: "2rem auto",
//     padding: "0 1rem",
//     fontFamily: "system-ui",
//     color: "white",
//   };

//   const table: React.CSSProperties = {
//     width: "100%",
//     borderCollapse: "collapse",
//     tableLayout: "fixed", // ✅ keeps columns stable
//     fontSize: "0.95rem",
//   };

//   const th: React.CSSProperties = {
//     borderBottom: "1px solid #444",
//     textAlign: "left",
//     padding: "0.6rem 0.5rem",
//     fontWeight: 700,
//     color: "white",
//   };

//   const td: React.CSSProperties = {
//     padding: "0.55rem 0.5rem",
//     borderBottom: "1px solid #2a2a2a",
//     verticalAlign: "top",
//   };

//   const muted: React.CSSProperties = { color: "#bbb" };

//   const btnBase: React.CSSProperties = {
//     padding: "0.25rem 0.6rem",
//     border: "none",
//     borderRadius: 4,
//     cursor: "pointer",
//     fontWeight: 600,
//     fontSize: "0.85rem",
//     lineHeight: 1.2,
//     whiteSpace: "nowrap",
//   };

//   return (
//     <div style={page}>
//       <h1 style={{ marginBottom: "0.25rem" }}>Parcel Assessment Lookup</h1>

//       <form onSubmit={handleSubmit} style={{ margin: "1rem 0 1.25rem" }}>
//         <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
//           Parcel / Address / ID:
//           <input
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             style={{
//               padding: "0.35rem 0.5rem",
//               minWidth: 360,
//               background: "#2b2b2b",
//               border: "1px solid #555",
//               borderRadius: 4,
//               color: "white",
//               outline: "none",
//             }}
//           />
//         </label>
//         <button
//           type="submit"
//           disabled={loading}
//           style={{
//             marginLeft: "0.75rem",
//             padding: "0.4rem 1rem",
//             borderRadius: 4,
//             border: "1px solid #666",
//             background: "#3a3a3a",
//             color: "white",
//             cursor: "pointer",
//             fontWeight: 700,
//           }}
//         >
//           {loading ? "Searching..." : "Search"}
//         </button>
//       </form>

//       {error && (
//         <div style={{ color: "#ff5b5b", marginBottom: "0.75rem", fontWeight: 600 }}>
//           Error: {error}
//         </div>
//       )}

//       {results.length > 0 && (
//         <table style={table}>
//           {/* ✅ stable column widths */}
//           <colgroup>
//             <col style={{ width: "140px" }} />
//             <col style={{ width: "420px" }} />
//             <col style={{ width: "130px" }} />
//             <col style={{ width: "140px" }} />
//             <col style={{ width: "140px" }} />
//             <col style={{ width: "160px" }} />
//           </colgroup>

//           <thead>
//             <tr>
//               <th style={th}>Parcel #</th>
//               <th style={th}>Address</th>
//               <th style={{ ...th, textAlign: "right" }}>Land (latest)</th>
//               <th style={{ ...th, textAlign: "right" }}>Building (latest)</th>
//               <th style={{ ...th, textAlign: "right" }}>Assessed (latest)</th>
//               <th style={{ ...th, textAlign: "right" }}>Actions</th>
//             </tr>
//           </thead>

//           <tbody>
//             {results.map((p) => {
//               const latest = p.latestAssessment ?? null;
//               const isOpen = openRow === p.id;
//               const assessments = assessmentsById[p.id] ?? [];

//               return (
//                 <tbody key={p.id}>
//                   <tr>
//                     <td style={td}>
//                       <div style={{ fontWeight: 700 }}>{p.parcelNumber}</div>
//                       <div style={{ ...muted, fontSize: "0.82rem" }}>{p.id}</div>
//                     </td>

//                     <td style={td}>
//                       <div style={{ fontWeight: 700, wordBreak: "break-word" }}>{p.siteAddress}</div>
//                       <div style={{ ...muted, fontSize: "0.85rem", marginTop: 2 }}>
//                         {p.ownerName ? `Owner: ${p.ownerName}` : "Owner: -"}{" "}
//                         {p.jurisdictionName ? `• Jurisdiction: ${p.jurisdictionName}` : ""}
//                       </div>
//                     </td>

//                     <td style={{ ...td, textAlign: "right" }}>
//                       {latest ? fmtMoney(latest.landValue) : <span style={muted}>-</span>}
//                     </td>

//                     <td style={{ ...td, textAlign: "right" }}>
//                       {latest ? fmtMoney(latest.buildingValue) : <span style={muted}>-</span>}
//                     </td>

//                     <td style={{ ...td, textAlign: "right" }}>
//                       {latest ? fmtMoney(latest.assessedValue) : <span style={muted}>-</span>}
//                     </td>

//                     {/* ✅ keep buttons always inside Actions column, right-aligned */}
//                     <td style={{ ...td, textAlign: "right" }}>
//                       <div style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
//                         <button
//                           type="button"
//                           onClick={() => toggleAssessments(p.id)}
//                           style={{
//                             ...btnBase,
//                             background: "#2f2f2f",
//                             border: "1px solid #5a5a5a",
//                             color: "white",
//                           }}
//                         >
//                           {rowLoading === p.id ? "Loading..." : isOpen ? "Hide assessments" : "View assessments"}
//                         </button>

//                         <button
//                           type="button"
//                           onClick={() => handleDelete(p.id)}
//                           style={{
//                             ...btnBase,
//                             background: "#f44336",
//                             color: "white",
//                           }}
//                         >
//                           Delete
//                         </button>
//                       </div>
//                     </td>
//                   </tr>

//                   {/* ✅ expanded row is a full-width row */}
//                   {isOpen && (
//                     <tr>
//                       <td colSpan={6} style={{ padding: "0.75rem 0.75rem 1rem", background: "#111" }}>
//                         <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
//                           <div style={{ fontWeight: 800 }}>Assessments ({assessments.length})</div>
//                           <div style={{ ...muted, fontSize: "0.85rem" }}>
//                             Sorted by Tax Year (desc), CreatedAt (desc)
//                           </div>
//                         </div>

//                         {assessments.length === 0 ? (
//                           <div style={{ ...muted, marginTop: "0.5rem" }}>No assessments found for this parcel.</div>
//                         ) : (
//                           <div style={{ marginTop: "0.6rem" }}>
//                             <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
//                               <colgroup>
//                                 <col style={{ width: "140px" }} />
//                                 <col style={{ width: "180px" }} />
//                                 <col style={{ width: "180px" }} />
//                                 <col style={{ width: "200px" }} />
//                                 <col style={{ width: "200px" }} />
//                               </colgroup>
//                               <thead>
//                                 <tr>
//                                   <th style={{ ...th, borderBottom: "1px solid #333" }}>Tax year</th>
//                                   <th style={{ ...th, borderBottom: "1px solid #333", textAlign: "right" }}>Land</th>
//                                   <th style={{ ...th, borderBottom: "1px solid #333", textAlign: "right" }}>Building</th>
//                                   <th style={{ ...th, borderBottom: "1px solid #333", textAlign: "right" }}>
//                                     Total assessed
//                                   </th>
//                                   <th style={{ ...th, borderBottom: "1px solid #333" }}>Risk band</th>
//                                 </tr>
//                               </thead>
//                               <tbody>
//                                 {assessments.map((a) => (
//                                   <tr key={a.id}>
//                                     <td style={{ ...td, borderBottom: "1px solid #222" }}>{a.taxYear}</td>
//                                     <td style={{ ...td, borderBottom: "1px solid #222", textAlign: "right" }}>
//                                       {fmtMoney(a.landValue)}
//                                     </td>
//                                     <td style={{ ...td, borderBottom: "1px solid #222", textAlign: "right" }}>
//                                       {fmtMoney(a.buildingValue)}
//                                     </td>
//                                     <td style={{ ...td, borderBottom: "1px solid #222", textAlign: "right" }}>
//                                       {fmtMoney(a.assessedValue)}
//                                     </td>
//                                     <td style={{ ...td, borderBottom: "1px solid #222" }}>{a.riskBand ?? "-"}</td>
//                                   </tr>
//                                 ))}
//                               </tbody>
//                             </table>
//                           </div>
//                         )}
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               );
//             })}
//           </tbody>
//         </table>
//       )}

//       {!loading && results.length === 0 && !error && (
//         <p style={{ color: "#999" }}>No parcels loaded yet. Try a search.</p>
//       )}
//     </div>
//   );
// }

//////////////////////////////////////////////////////
// using Microsoft.AspNetCore.Mvc;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using ParcelAssessmentService.Dto;

// namespace ParcelAssessmentService.Controllers;

// [ApiController]
// [Route("api/[controller]")]
// public class ParcelsController : ControllerBase
// {
//     private readonly ParcelAssessmentDbContext _context;

//     public ParcelsController(ParcelAssessmentDbContext context)
//     {
//         _context = context;
//     }

//     // GET: api/parcels?query=123 Main
//     [HttpGet]
//     public async Task<ActionResult<IEnumerable<ParcelSummaryDto>>> SearchParcels([FromQuery] string? query)
//     {
//         // Base query (no tracking for performance)
//         var q = _context.Parcels
//             .AsNoTracking()
//             .Include(p => p.Owner)
//             .Include(p => p.Jurisdiction)
//             .AsQueryable();

//         if (!string.IsNullOrWhiteSpace(query))
//         {
//             var trimmed = query.Trim();

//             // Postgres-friendly case-insensitive match
//             q = q.Where(p =>
//                 EF.Functions.ILike(p.ParcelNumber, $"%{trimmed}%") ||
//                 EF.Functions.ILike(p.SiteAddress, $"%{trimmed}%") ||
//                 p.Id.ToString() == trimmed
//             );
//         }

//         // Pull parcels first (without assessments)
//         var parcels = await q
//             .OrderBy(p => p.ParcelNumber)
//             .Take(200)
//             .ToListAsync();

//         if (parcels.Count == 0)
//             return Ok(Array.Empty<ParcelSummaryDto>());

//         // Fetch latest assessment per parcel efficiently (avoids Include Assessments)
//         var parcelIds = parcels.Select(p => p.Id).ToList();

//         var latestByParcel = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => parcelIds.Contains(a.ParcelId))
//             .GroupBy(a => a.ParcelId)
//             .Select(g => g
//                 .OrderByDescending(a => a.TaxYear)
//                 .ThenByDescending(a => a.CreatedAt)
//                 .FirstOrDefault())
//             .ToListAsync();

//         var latestMap = latestByParcel
//             .Where(a => a != null)
//             .ToDictionary(a => a!.ParcelId, a => a!);

//         var results = parcels.Select(p =>
//         {
//             latestMap.TryGetValue(p.Id, out var latest);

//             AssessmentSnapshotDto? latestDto = null;
//             if (latest != null)
//             {
//                 latestDto = new AssessmentSnapshotDto(
//                     latest.TaxYear,
//                     latest.LandValue,
//                     latest.BuildingValue,
//                     latest.LandValue + latest.BuildingValue,
//                     null
//                 );
//             }

//             return new ParcelSummaryDto(
//                 p.Id,
//                 p.ParcelNumber,
//                 p.SiteAddress,
//                 p.LandAreaSqFt,
//                 p.Latitude,
//                 p.Longitude,
//                 p.Owner?.Name,
//                 p.Jurisdiction?.Name,
//                 latestDto
//             );
//         }).ToList();

//         return Ok(results);
//     }

//     // GET: api/parcels/{id}
//     [HttpGet("{id:guid}")]
//     public async Task<ActionResult<ParcelDetailDto>> GetParcel(Guid id)
//     {
//         var parcel = await _context.Parcels
//             .AsNoTracking()
//             .Include(p => p.Owner)
//             .Include(p => p.Jurisdiction)
//             .FirstOrDefaultAsync(p => p.Id == id);

//         if (parcel == null)
//             return NotFound($"Parcel {id} not found.");

//         var assessments = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == id)
//             .OrderByDescending(a => a.TaxYear)
//             .ThenByDescending(a => a.CreatedAt)
//             .Select(a => new AssessmentDto(
//                 a.Id,
//                 a.TaxYear,
//                 a.LandValue,
//                 a.BuildingValue,
//                 a.LandValue + a.BuildingValue,
//                 null
//             ))
//             .ToListAsync();

//         var latestAssessedValue = assessments.FirstOrDefault()?.AssessedValue ?? 0m;

//         var sales = await _context.Sales
//             .AsNoTracking()
//             .Where(s => s.ParcelId == id)
//             .OrderByDescending(s => s.SaleDate)
//             .Select(s => new SaleDto(
//                 s.Id,
//                 DateOnly.FromDateTime(s.SaleDate),
//                 s.SalePrice,
//                 s.SalePrice == 0m ? 0m : (latestAssessedValue / s.SalePrice)
//             ))
//             .ToListAsync();

//         var dto = new ParcelDetailDto(
//             parcel.Id,
//             parcel.ParcelNumber,
//             parcel.SiteAddress,
//             parcel.LandAreaSqFt,
//             parcel.Latitude,
//             parcel.Longitude,
//             parcel.OwnerId,
//             parcel.Owner?.Name,
//             parcel.JurisdictionId,
//             parcel.Jurisdiction?.Name,
//             assessments,
//             sales
//         );

//         return Ok(dto);
//     }

//     // ✅ Endpoint for "View assessments"
//     // GET: api/parcels/{id}/assessments
//     [HttpGet("{id:guid}/assessments")]
//     public async Task<ActionResult<IEnumerable<AssessmentDto>>> GetParcelAssessments(Guid id)
//     {
//         var exists = await _context.Parcels
//             .AsNoTracking()
//             .AnyAsync(p => p.Id == id);

//         if (!exists)
//             return NotFound($"Parcel {id} not found.");

//         var assessments = await _context.Assessments
//             .AsNoTracking()
//             .Where(a => a.ParcelId == id)
//             .OrderByDescending(a => a.TaxYear)
//             .ThenByDescending(a => a.CreatedAt)
//             .Select(a => new AssessmentDto(
//                 a.Id,
//                 a.TaxYear,
//                 a.LandValue,
//                 a.BuildingValue,
//                 a.LandValue + a.BuildingValue,
//                 null
//             ))
//             .ToListAsync();

//         return Ok(assessments);
//     }

//     // DELETE: api/parcels/{id}
//     [HttpDelete("{id:guid}")]
//     public async Task<IActionResult> DeleteParcel(Guid id)
//     {
//         var parcel = await _context.Parcels
//             .Include(p => p.Assessments)
//             .Include(p => p.Sales)
//             .FirstOrDefaultAsync(p => p.Id == id);

//         if (parcel == null)
//             return NotFound($"Parcel {id} not found.");

//         _context.Assessments.RemoveRange(parcel.Assessments);
//         _context.Sales.RemoveRange(parcel.Sales);
//         _context.Parcels.Remove(parcel);

//         await _context.SaveChangesAsync();
//         return NoContent();
//     }
// }
