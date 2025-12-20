import { useState } from "react";
import {
  searchParcels,
  deleteParcel,
  getAssessmentsByParcel, // must exist in client.ts
  ParcelSummaryDto,
} from "../api/client";

type Assessment = {
  id: string;
  parcelId: string;
  taxYear: number;
  landValue: number;
  buildingValue: number;
  totalAssessedValue: number;
  marketValueEstimate: number | null;
  createdAt: string; // ISO string
};

export function ParcelLookupPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [rowLoading, setRowLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [results, setResults] = useState<ParcelSummaryDto[]>([]);
  const [openRow, setOpenRow] = useState<string | null>(null);

  // parcelId -> assessments[]
  const [assessmentsById, setAssessmentsById] = useState<Record<string, Assessment[]>>({});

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
      setResults(data ?? []);
      setAssessmentsById({});
      setOpenRow(null);

      if (!data || data.length === 0) setError("No parcels found for that query.");
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error contacting the API.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this parcel (and its assessments)?")) return;

    try {
      await deleteParcel(id);
      setResults((cur) => cur.filter((p) => p.id !== id));
      setAssessmentsById((cur) => {
        const copy = { ...cur };
        delete copy[id];
        return copy;
      });
      if (openRow === id) setOpenRow(null);
    } catch (err: any) {
      alert(err?.message ?? "Failed to delete parcel.");
    }
  };

  const toggleAssessments = async (parcelId: string) => {
    if (openRow === parcelId) {
      setOpenRow(null);
      return;
    }

    setOpenRow(parcelId);

    // already fetched
    if (assessmentsById[parcelId]) return;

    try {
      setRowLoading(parcelId);
      const list = (await getAssessmentsByParcel(parcelId)) as Assessment[];

      // createdAt DESC (newest first)
      const sorted = [...(list ?? [])].sort((a, b) => {
        const da = new Date(a.createdAt).getTime();
        const db = new Date(b.createdAt).getTime();
        return db - da;
      });

      setAssessmentsById((cur) => ({ ...cur, [parcelId]: sorted }));
    } catch (err: any) {
      setError(err?.message ?? "Failed to load assessments.");
      setAssessmentsById((cur) => ({ ...cur, [parcelId]: [] }));
    } finally {
      setRowLoading(null);
    }
  };

  const fmtMoney = (n: number) => `$${Math.round(n).toLocaleString()}`;
  const fmtDateTime = (iso: string) => {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleString();
  };

  const th: React.CSSProperties = {
    borderBottom: "1px solid #333",
    padding: "0.6rem 0.6rem",
    textAlign: "left",
    color: "#ddd",
    fontWeight: 700,
    whiteSpace: "nowrap",
  };

  const td: React.CSSProperties = {
    borderBottom: "1px solid #222",
    padding: "0.6rem 0.6rem",
    color: "#eee",
    verticalAlign: "top",
  };

  const tdNum: React.CSSProperties = { ...td, textAlign: "right", whiteSpace: "nowrap" };
  const tdCenter: React.CSSProperties = { ...td, textAlign: "center", whiteSpace: "nowrap" };

  const btn: React.CSSProperties = {
    padding: "0.28rem 0.7rem",
    borderRadius: 6,
    border: "1px solid #666",
    background: "#2b2b2b",
    color: "#fff",
    cursor: "pointer",
    fontSize: "0.9rem",
  };

  const btnDanger: React.CSSProperties = {
    ...btn,
    border: "1px solid #b71c1c",
    background: "#e53935",
  };

  return (
    <div style={{ maxWidth: 1150, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui" }}>
      <h1 style={{ marginBottom: "0.4rem" }}>Parcel Assessment Lookup</h1>

      <form
        onSubmit={handleSubmit}
        style={{ marginBottom: "1.2rem", display: "flex", gap: "0.7rem", alignItems: "center" }}
      >
        <label style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <span style={{ color: "#ddd" }}>Parcel / Address / ID:</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              padding: "0.35rem 0.6rem",
              minWidth: 360,
              borderRadius: 6,
              border: "1px solid #555",
              background: "#1b1b1b",
              color: "#fff",
            }}
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "0.45rem 0.95rem",
            borderRadius: 6,
            border: "1px solid #666",
            background: loading ? "#333" : "#444",
            color: "white",
            cursor: loading ? "default" : "pointer",
          }}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <div style={{ color: "#ff6b6b", marginBottom: "0.9rem" }}>Error: {error}</div>}

      {results.length > 0 && (
        <div style={{ border: "1px solid #222", borderRadius: 10, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", background: "#101010" }}>
            <colgroup>
              <col style={{ width: "16%" }} />
              <col style={{ width: "36%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "6%" }} />
              <col style={{ width: "6%" }} />
            </colgroup>

            <thead style={{ background: "#141414" }}>
              <tr>
                <th style={th}>Parcel #</th>
                <th style={th}>Address</th>
                <th style={{ ...th, textAlign: "right" }}>Land (latest)</th>
                <th style={{ ...th, textAlign: "right" }}>Building (latest)</th>
                <th style={{ ...th, textAlign: "right" }}>Assessed (latest)</th>
                <th style={{ ...th, textAlign: "center" }}>Assessments</th>
                <th style={{ ...th, textAlign: "center" }}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {results.map((p) => {
                const latest = p.latestAssessment ?? null;
                const isOpen = openRow === p.id;
                const assessments = assessmentsById[p.id] ?? [];

                return (
                  <tr key={p.id}>
                    <td style={td}>{p.parcelNumber}</td>
                    <td style={td}>{p.siteAddress}</td>
                    <td style={tdNum}>{latest ? fmtMoney(latest.landValue) : "-"}</td>
                    <td style={tdNum}>{latest ? fmtMoney(latest.buildingValue) : "-"}</td>
                    <td style={tdNum}>{latest ? fmtMoney(latest.assessedValue) : "-"}</td>

                    <td style={tdCenter}>
                      <button type="button" onClick={() => toggleAssessments(p.id)} style={btn}>
                        {rowLoading === p.id ? "..." : isOpen ? "Hide" : "View"}
                      </button>
                    </td>

                    <td style={tdCenter}>
                      <button type="button" onClick={() => handleDelete(p.id)} style={btnDanger}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* Expanded rows */}
              {results.map((p) => {
                const isOpen = openRow === p.id;
                if (!isOpen) return null;

                const assessments = assessmentsById[p.id] ?? [];

                return (
                  <tr key={`${p.id}-expanded`}>
                    <td colSpan={7} style={{ padding: "0.9rem", background: "#0c0c0c", borderTop: "1px solid #222" }}>
                      <div style={{ fontWeight: 800, marginBottom: "0.6rem", color: "#fff" }}>
                        Assessments ({assessments.length}) – newest first
                      </div>

                      {assessments.length === 0 ? (
                        <div style={{ color: "#bbb" }}>No assessments found for this parcel.</div>
                      ) : (
                        <div style={{ border: "1px solid #222", borderRadius: 10, overflow: "hidden" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", background: "#0f0f0f" }}>
                            <thead style={{ background: "#141414" }}>
                              <tr>
                                <th style={th}>Created</th>
                                <th style={th}>Tax year</th>
                                <th style={{ ...th, textAlign: "right" }}>Land</th>
                                <th style={{ ...th, textAlign: "right" }}>Building</th>
                                <th style={{ ...th, textAlign: "right" }}>Total assessed</th>
                                <th style={{ ...th, textAlign: "right" }}>Market value</th>
                              </tr>
                            </thead>
                            <tbody>
                              {assessments.map((a) => (
                                <tr key={a.id}>
                                  <td style={td}>{fmtDateTime(a.createdAt)}</td>
                                  <td style={td}>{a.taxYear}</td>
                                  <td style={tdNum}>{fmtMoney(a.landValue)}</td>
                                  <td style={tdNum}>{fmtMoney(a.buildingValue)}</td>
                                  <td style={tdNum}>{fmtMoney(a.totalAssessedValue)}</td>
                                  <td style={tdNum}>
                                    {a.marketValueEstimate == null ? "-" : fmtMoney(a.marketValueEstimate)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && results.length === 0 && !error && <p style={{ color: "#888" }}>No parcels loaded yet. Try a search.</p>}
    </div>
  );
}


// ////////////////////////////////////////////////////////////////

// //rontend/src/pages/ParcelLookupPage.tsx
// import { useState } from "react";
// import {
//   searchParcels,
//   deleteParcel,
//   getAssessmentsByParcel,
//   ParcelSummaryDto,
//   Assessment,
// } from "../api/client";

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [results, setResults] = useState<ParcelSummaryDto[]>([]);

//   // parcelId -> assessments[]
//   const [assessmentsById, setAssessmentsById] = useState<Record<string, Assessment[]>>(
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
//       setResults([]);
//       setAssessmentsById({});
//       setOpenRow(null);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = async (id: string) => {
//     if (!window.confirm("Delete this parcel (and its assessments)?")) return;

//     try {
//       await deleteParcel(id);
//       setResults((current) => current.filter((p) => p.id !== id));
//       setAssessmentsById((current) => {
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

//     setError(null);
//     setOpenRow(parcelId);

//     // already fetched
//     if (assessmentsById[parcelId]) return;

//     try {
//       setRowLoading(parcelId);

//       // ✅ call the endpoint that exists in Swagger:
//       // GET /api/Assessments/byParcel/{parcelId}
//       const list = await getAssessmentsByParcel(parcelId);

//       setAssessmentsById((cur) => ({ ...cur, [parcelId]: list }));
//     } catch (err: any) {
//       setError(err.message ?? "Failed to load assessments.");
//       // keep row open but show "no assessments"
//       setAssessmentsById((cur) => ({ ...cur, [parcelId]: [] }));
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
//               const assessments = assessmentsById[p.id] ?? [];

//               return (
//                 <tbody key={p.id}>
//                   <tr>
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
//                                   Total assessed
//                                 </th>
//                                 <th style={{ borderBottom: "1px solid #444", textAlign: "right", padding: "0.35rem" }}>
//                                   Market value
//                                 </th>
//                               </tr>
//                             </thead>
//                             <tbody>
//                               {assessments.map((a) => (
//                                 <tr key={a.id}>
//                                   <td style={{ padding: "0.35rem" }}>{a.taxYear}</td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.landValue)}</td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>{fmtMoney(a.buildingValue)}</td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>
//                                     {fmtMoney(a.totalAssessedValue)}
//                                   </td>
//                                   <td style={{ padding: "0.35rem", textAlign: "right" }}>
//                                     {a.marketValueEstimate != null ? fmtMoney(a.marketValueEstimate) : "-"}
//                                   </td>
//                                 </tr>
//                               ))}
//                             </tbody>
//                           </table>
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
//         <p style={{ color: "#666" }}>No parcels loaded yet. Try a search.</p>
//       )}
//     </div>
//   );
// }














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
