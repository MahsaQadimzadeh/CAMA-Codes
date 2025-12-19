// frontend/src/pages/ParcelLookupPage.tsx
import { useState } from "react";
import {
  searchParcels,
  deleteParcel,
  getAssessmentsByParcel,
  ParcelSummaryDto,
  Assessment,
} from "../api/client";

export function ParcelLookupPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ParcelSummaryDto[]>([]);

  // parcelId -> assessments[]
  const [assessmentsById, setAssessmentsById] = useState<Record<string, Assessment[]>>(
    {}
  );

  const [openRow, setOpenRow] = useState<string | null>(null);
  const [rowLoading, setRowLoading] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = query.trim();
    if (!trimmed) {
      setError("Please enter a parcel number, address, or ID.");
      return;
    }

    try {
      setLoading(true);
      const data = await searchParcels(trimmed);

      if (!data || data.length === 0) {
        setResults([]);
        setAssessmentsById({});
        setOpenRow(null);
        setError("No parcels found for that query.");
      } else {
        setResults(data);
        setAssessmentsById({});
        setOpenRow(null);
      }
    } catch (err: any) {
      setError(err.message ?? "Unexpected error contacting the API.");
      setResults([]);
      setAssessmentsById({});
      setOpenRow(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this parcel (and its assessments)?")) return;

    try {
      await deleteParcel(id);
      setResults((current) => current.filter((p) => p.id !== id));
      setAssessmentsById((current) => {
        const copy = { ...current };
        delete copy[id];
        return copy;
      });
      if (openRow === id) setOpenRow(null);
    } catch (err: any) {
      alert(err.message ?? "Failed to delete parcel.");
    }
  };

  const toggleAssessments = async (parcelId: string) => {
    // collapse if already open
    if (openRow === parcelId) {
      setOpenRow(null);
      return;
    }

    setError(null);
    setOpenRow(parcelId);

    // already fetched
    if (assessmentsById[parcelId]) return;

    try {
      setRowLoading(parcelId);

      // ✅ call the endpoint that exists in Swagger:
      // GET /api/Assessments/byParcel/{parcelId}
      const list = await getAssessmentsByParcel(parcelId);

      setAssessmentsById((cur) => ({ ...cur, [parcelId]: list }));
    } catch (err: any) {
      setError(err.message ?? "Failed to load assessments.");
      // keep row open but show "no assessments"
      setAssessmentsById((cur) => ({ ...cur, [parcelId]: [] }));
    } finally {
      setRowLoading(null);
    }
  };

  const fmtMoney = (n: number) => `$${n.toLocaleString()}`;

  return (
    <div style={{ maxWidth: 1100, margin: "2rem auto", fontFamily: "system-ui" }}>
      <h1>Parcel Assessment Lookup</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
        <label>
          Parcel / Address / ID:
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginLeft: "0.5rem", padding: "0.25rem 0.5rem", minWidth: 320 }}
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          style={{ marginLeft: "0.5rem", padding: "0.3rem 0.9rem" }}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && (
        <div style={{ color: "red", marginBottom: "0.75rem" }}>
          Error: {error}
        </div>
      )}

      {results.length > 0 && (
        <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "0.95rem" }}>
          <thead>
            <tr>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "0.4rem" }}>
                Parcel #
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "0.4rem" }}>
                Address
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "right", padding: "0.4rem" }}>
                Land (latest)
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "right", padding: "0.4rem" }}>
                Building (latest)
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "right", padding: "0.4rem" }}>
                Assessed (latest)
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "center", padding: "0.4rem" }}>
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {results.map((p) => {
              const latest = p.latestAssessment ?? null;
              const isOpen = openRow === p.id;
              const assessments = assessmentsById[p.id] ?? [];

              return (
                <tbody key={p.id}>
                  <tr>
                    <td style={{ padding: "0.35rem 0.4rem" }}>{p.parcelNumber}</td>
                    <td style={{ padding: "0.35rem 0.4rem" }}>{p.siteAddress}</td>
                    <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
                      {latest ? fmtMoney(latest.landValue) : "-"}
                    </td>
                    <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
                      {latest ? fmtMoney(latest.buildingValue) : "-"}
                    </td>
                    <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
                      {latest ? fmtMoney(latest.assessedValue) : "-"}
                    </td>
                    <td style={{ padding: "0.35rem 0.4rem", textAlign: "center", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        onClick={() => toggleAssessments(p.id)}
                        style={{
                          padding: "0.2rem 0.6rem",
                          marginRight: "0.5rem",
                          background: "#444",
                          color: "white",
                          border: "none",
                          borderRadius: 3,
                          cursor: "pointer",
                        }}
                      >
                        {rowLoading === p.id ? "Loading..." : isOpen ? "Hide assessments" : "View assessments"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        style={{
                          padding: "0.2rem 0.6rem",
                          background: "#f44336",
                          color: "white",
                          border: "none",
                          borderRadius: 3,
                          cursor: "pointer",
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>

                  {isOpen && (
                    <tr>
                      <td colSpan={6} style={{ padding: "0.75rem 0.4rem", background: "#111", color: "#fff" }}>
                        <div style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
                          Assessments ({assessments.length})
                        </div>

                        {assessments.length === 0 ? (
                          <div style={{ color: "#bbb" }}>No assessments found for this parcel.</div>
                        ) : (
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                            <thead>
                              <tr>
                                <th style={{ borderBottom: "1px solid #444", textAlign: "left", padding: "0.35rem" }}>
                                  Tax year
                                </th>
                                <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
                                  Land
                                </th>
                                <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
                                  Building
                                </th>
                                <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
                                  Total assessed
                                </th>
                                <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
                                  Market value
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {assessments.map((a) => (
                                <tr key={a.id}>
                                  <td style={{ padding: "0.35rem" }}>{a.taxYear}</td>
                                  <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.landValue)}</td>
                                  <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.buildingValue)}</td>
                                  <td style={{ padding: "0.35rem", textAlign: "right" }}>
                                    {fmtMoney(a.totalAssessedValue)}
                                  </td>
                                  <td style={{ padding: "0.35rem", textAlign: "right" }}>
                                    {a.marketValueEstimate != null ? fmtMoney(a.marketValueEstimate) : "-"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              );
            })}
          </tbody>
        </table>
      )}

      {!loading && results.length === 0 && !error && (
        <p style={{ color: "#666" }}>No parcels loaded yet. Try a search.</p>
      )}
    </div>
  );
}

////////////////////////////
// import { useState } from "react";
// import {
//   searchParcels,
//   deleteParcel,
//   getParcel,
//   ParcelSummaryDto,
//   ParcelDetailDto,
// } from "../api/client";

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [results, setResults] = useState<ParcelSummaryDto[]>([]);

//   // parcelId -> full parcel detail (includes assessments[])
//   const [detailsById, setDetailsById] = useState<Record<string, ParcelDetailDto>>(
//     {}
//   );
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
//         setDetailsById({});
//         setOpenRow(null);
//         setError("No parcels found for that query.");
//       } else {
//         setResults(data);
//         setDetailsById({});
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
//       setResults((current) => current.filter((p) => p.id !== id));
//       setDetailsById((current) => {
//         const copy = { ...current };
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
//     if (detailsById[parcelId]) return;

//     try {
//       setRowLoading(parcelId);
//       const detail = await getParcel(parcelId);
//       setDetailsById((cur) => ({ ...cur, [parcelId]: detail }));
//     } catch (err: any) {
//       setError(err.message ?? "Failed to load parcel details.");
//     } finally {
//       setRowLoading(null);
//     }
//   };

//   const fmtMoney = (n: number) => `$${n.toLocaleString()}`;

//   return (
//     <div style={{ maxWidth: 1100, margin: "2rem auto", fontFamily: "system-ui" }}>
//       <h1>Parcel Assessment Lookup</h1>

//       <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
//         <label>
//           Parcel / Address / ID:
//           <input
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             style={{ marginLeft: "0.5rem", padding: "0.25rem 0.5rem", minWidth: 320 }}
//           />
//         </label>
//         <button
//           type="submit"
//           disabled={loading}
//           style={{ marginLeft: "0.5rem", padding: "0.3rem 0.9rem" }}
//         >
//           {loading ? "Searching..." : "Search"}
//         </button>
//       </form>

//       {error && (
//         <div style={{ color: "red", marginBottom: "0.75rem" }}>
//           Error: {error}
//         </div>
//       )}

//       {results.length > 0 && (
//         <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "0.95rem" }}>
//           <thead>
//             <tr>
//               <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "0.4rem" }}>
//                 Parcel #
//               </th>
//               <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "0.4rem" }}>
//                 Address
//               </th>
//               <th style={{ borderBottom: "1px solid #ccc", textAlign: "right", padding: "0.4rem" }}>
//                 Land (latest)
//               </th>
//               <th style={{ borderBottom: "1px solid #ccc", textAlign: "right", padding: "0.4rem" }}>
//                 Building (latest)
//               </th>
//               <th style={{ borderBottom: "1px solid #ccc", textAlign: "right", padding: "0.4rem" }}>
//                 Assessed (latest)
//               </th>
//               <th style={{ borderBottom: "1px solid #ccc", textAlign: "center", padding: "0.4rem" }}>
//                 Actions
//               </th>
//             </tr>
//           </thead>

//           <tbody>
//             {results.map((p) => {
//               const latest = p.latestAssessment ?? null;
//               const isOpen = openRow === p.id;
//               const detail = detailsById[p.id];
//               const assessments = detail?.assessments ?? [];

//               return (
//                 <>
//                   <tr key={p.id}>
//                     <td style={{ padding: "0.35rem 0.4rem" }}>{p.parcelNumber}</td>
//                     <td style={{ padding: "0.35rem 0.4rem" }}>{p.siteAddress}</td>
//                     <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
//                       {latest ? fmtMoney(latest.landValue) : "-"}
//                     </td>
//                     <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
//                       {latest ? fmtMoney(latest.buildingValue) : "-"}
//                     </td>
//                     <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
//                       {latest ? fmtMoney(latest.assessedValue) : "-"}
//                     </td>
//                     <td style={{ padding: "0.35rem 0.4rem", textAlign: "center", whiteSpace: "nowrap" }}>
//                       <button
//                         type="button"
//                         onClick={() => toggleAssessments(p.id)}
//                         style={{
//                           padding: "0.2rem 0.6rem",
//                           marginRight: "0.5rem",
//                           background: "#444",
//                           color: "white",
//                           border: "none",
//                           borderRadius: 3,
//                           cursor: "pointer",
//                         }}
//                       >
//                         {rowLoading === p.id ? "Loading..." : isOpen ? "Hide assessments" : "View assessments"}
//                       </button>

//                       <button
//                         type="button"
//                         onClick={() => handleDelete(p.id)}
//                         style={{
//                           padding: "0.2rem 0.6rem",
//                           background: "#f44336",
//                           color: "white",
//                           border: "none",
//                           borderRadius: 3,
//                           cursor: "pointer",
//                         }}
//                       >
//                         Delete
//                       </button>
//                     </td>
//                   </tr>

//                   {isOpen && (
//                     <tr>
//                       <td colSpan={6} style={{ padding: "0.75rem 0.4rem", background: "#111", color: "#fff" }}>
//                         <div style={{ fontWeight: 600, marginBottom: "0.5rem" }}>
//                           Assessments ({assessments.length})
//                         </div>

//                         {assessments.length === 0 ? (
//                           <div style={{ color: "#bbb" }}>No assessments found for this parcel.</div>
//                         ) : (
//                           <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
//                             <thead>
//                               <tr>
//                                 <th style={{ borderBottom: "1px solid #444", textAlign: "left", padding: "0.35rem" }}>
//                                   Tax year
//                                 </th>
//                                 <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
//                                   Land
//                                 </th>
//                                 <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
//                                   Building
//                                 </th>
//                                 <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
//                                   Assessed
//                                 </th>
//                                 <th style={{ borderBottom: "1px solid #444", textAlign: "left", padding: "0.35rem" }}>
//                                   Risk band
//                                 </th>
//                               </tr>
//                             </thead>
//                             <tbody>
//                               {assessments.map((a) => (
//                                 <tr key={a.id}>
//                                   <td style={{ padding: "0.35rem" }}>{a.taxYear}</td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.landValue)}</td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.buildingValue)}</td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.assessedValue)}</td>
//                                   <td style={{ padding: "0.35rem" }}>{a.riskBand ?? "-"}</td>
//                                 </tr>
//                               ))}
//                             </tbody>
//                           </table>
//                         )}
//                       </td>
//                     </tr>
//                   )}
//                 </>
//               );
//             })}
//           </tbody>
//         </table>
//       )}

//       {!loading && results.length === 0 && !error && (
//         <p style={{ color: "#666" }}>No parcels loaded yet. Try a search.</p>
//       )}
//     </div>
//   );
// }


/////////////////////////////////////////////////////////

// import { useState } from "react";
// import { searchParcels, deleteParcel, ParcelSummaryDto } from "../api/client";

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [results, setResults] = useState<ParcelSummaryDto[]>([]);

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
//         setError("No parcels found for that query.");
//       } else {
//         setResults(data);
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
//       setResults((current) => current.filter((p) => p.id !== id));
//     } catch (err: any) {
//       alert(err.message ?? "Failed to delete parcel.");
//     }
//   };

//   return (
//     <div style={{ maxWidth: 900, margin: "2rem auto", fontFamily: "system-ui" }}>
//       <h1>Parcel Assessment Lookup</h1>

//       <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
//         <label>
//           Parcel / Address / ID:
//           <input
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             style={{ marginLeft: "0.5rem", padding: "0.25rem 0.5rem", minWidth: 260 }}
//           />
//         </label>
//         <button
//           type="submit"
//           disabled={loading}
//           style={{ marginLeft: "0.5rem", padding: "0.3rem 0.9rem" }}
//         >
//           {loading ? "Searching..." : "Search"}
//         </button>
//       </form>

//       {error && (
//         <div style={{ color: "red", marginBottom: "0.75rem" }}>
//           Error: {error}
//         </div>
//       )}

//       {results.length > 0 && (
//         <table
//           style={{
//             borderCollapse: "collapse",
//             width: "100%",
//             fontSize: "0.95rem",
//           }}
//         >
//           <thead>
//             <tr>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "left",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Parcel #
//               </th>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "left",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Address
//               </th>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "right",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Land value
//               </th>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "right",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Building value
//               </th>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "right",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Total assessed
//               </th>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "center",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Risk band
//               </th>
//               <th
//                 style={{
//                   borderBottom: "1px solid #ccc",
//                   textAlign: "center",
//                   padding: "0.4rem",
//                 }}
//               >
//                 Actions
//               </th>
//             </tr>
//           </thead>
//           <tbody>
//             {results.map((p) => {
//               const a = p.latestAssessment;
//               return (
//                 <tr key={p.id}>
//                   <td style={{ padding: "0.35rem 0.4rem" }}>{p.parcelNumber}</td>
//                   <td style={{ padding: "0.35rem 0.4rem" }}>{p.siteAddress}</td>
//                   <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
//                     {a && a.landValue != null
//                       ? `$${a.landValue.toLocaleString()}`
//                       : "-"}
//                   </td>
//                   <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
//                     {a && a.buildingValue != null
//                       ? `$${a.buildingValue.toLocaleString()}`
//                       : "-"}
//                   </td>
//                   <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
//                     {a && a.assessedValue != null
//                       ? `$${a.assessedValue.toLocaleString()}`
//                       : "-"}
//                   </td>
//                   <td style={{ padding: "0.35rem 0.4rem", textAlign: "center" }}>
//                     {a?.riskBand ?? "-"}
//                   </td>
//                   <td
//                     style={{
//                       padding: "0.35rem 0.4rem",
//                       textAlign: "center",
//                       whiteSpace: "nowrap",
//                     }}
//                   >
//                     <button
//                       type="button"
//                       onClick={() => handleDelete(p.id)}
//                       style={{
//                         padding: "0.2rem 0.6rem",
//                         background: "#f44336",
//                         color: "white",
//                         border: "none",
//                         borderRadius: 3,
//                         cursor: "pointer",
//                       }}
//                     >
//                       Delete
//                     </button>
//                   </td>
//                 </tr>
//               );
//             })}
//           </tbody>
//         </table>
//       )}

//       {!loading && results.length === 0 && !error && (
//         <p style={{ color: "#666" }}>No parcels loaded yet. Try a search.</p>
//       )}
//     </div>
//   );
// }
