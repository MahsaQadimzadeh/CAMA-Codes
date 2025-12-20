
// frontend/src/pages/ParcelLookupPage.tsx
import { useMemo, useState } from "react";
import {
  searchParcels,
  deleteParcel,
  getAssessmentsByParcel,
  ParcelSummaryDto,
} from "../api/client";

/** Matches GET /api/assessments/byParcel/{parcelId} response (your Swagger screenshot) */
type Assessment = {
  id: string;
  parcelId: string;
  parcel: any | null;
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
    // collapse if already open
    if (openRow === parcelId) {
      setOpenRow(null);
      return;
    }

    setOpenRow(parcelId);

    // already fetched
    if (assessmentsById[parcelId]) return;

    try {
      setRowLoading(parcelId);
      const list = await getAssessmentsByParcel(parcelId);

      // Sort by createdAt DESC (newest first)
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

  // small UI helpers
  const styles = useMemo(() => {
    const thBase: React.CSSProperties = {
      borderBottom: "1px solid #333",
      textAlign: "left",
      padding: "0.55rem 0.5rem",
      fontWeight: 600,
      color: "#ddd",
      whiteSpace: "nowrap",
    };
    const tdBase: React.CSSProperties = {
      padding: "0.55rem 0.5rem",
      borderBottom: "1px solid #222",
      verticalAlign: "top",
      color: "#eee",
    };
    const num: React.CSSProperties = { ...tdBase, textAlign: "right", whiteSpace: "nowrap" };
    const btn: React.CSSProperties = {
      padding: "0.25rem 0.65rem",
      borderRadius: 6,
      border: "1px solid #666",
      background: "#2b2b2b",
      color: "#fff",
      cursor: "pointer",
      fontSize: "0.9rem",
      lineHeight: 1.1,
      whiteSpace: "nowrap",
    };
    const danger: React.CSSProperties = {
      ...btn,
      border: "1px solid #b71c1c",
      background: "#e53935",
    };

    return { thBase, tdBase, num, btn, danger };
  }, []);

  return (
    <div style={{ maxWidth: 1150, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui" }}>
      <h1 style={{ marginBottom: "0.3rem" }}>Parcel Assessment Lookup</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "1.25rem", display: "flex", gap: "0.6rem", alignItems: "center" }}>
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
            padding: "0.45rem 0.9rem",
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

      {error && (
        <div style={{ color: "#ff6b6b", marginBottom: "0.9rem" }}>
          Error: {error}
        </div>
      )}

      {results.length > 0 && (
        <div style={{ border: "1px solid #222", borderRadius: 10, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "16%" }} />
              <col style={{ width: "34%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "6%" }} />
            </colgroup>

            <thead style={{ background: "#141414" }}>
              <tr>
                <th style={styles.thBase}>Parcel #</th>
                <th style={styles.thBase}>Address</th>
                <th style={{ ...styles.thBase, textAlign: "right" }}>Land (latest)</th>
                <th style={{ ...styles.thBase, textAlign: "right" }}>Building (latest)</th>
                <th style={{ ...styles.thBase, textAlign: "right" }}>Assessed (latest)</th>
                <th style={{ ...styles.thBase, textAlign: "center" }}>Assessments</th>
                <th style={{ ...styles.thBase, textAlign: "center" }}>Actions</th>
              </tr>
            </thead>

            <tbody style={{ background: "#101010" }}>
              {results.map((p) => {
                const latest = p.latestAssessment ?? null;
                const isOpen = openRow === p.id;
                const assessments = assessmentsById[p.id] ?? [];

                return (
                  <tbody key={p.id}>
                    <tr>
                      <td style={styles.tdBase}>{p.parcelNumber}</td>
                      <td style={{ ...styles.tdBase, color: "#fff" }}>{p.siteAddress}</td>

                      <td style={styles.num}>{latest ? fmtMoney(latest.landValue) : "-"}</td>
                      <td style={styles.num}>{latest ? fmtMoney(latest.buildingValue) : "-"}</td>
                      <td style={styles.num}>{latest ? fmtMoney(latest.assessedValue) : "-"}</td>

                      <td style={{ ...styles.tdBase, textAlign: "center" }}>
                        <button type="button" onClick={() => toggleAssessments(p.id)} style={styles.btn}>
                          {rowLoading === p.id ? "Loading..." : isOpen ? "Hide" : "View"}
                        </button>
                      </td>

                      <td style={{ ...styles.tdBase, textAlign: "center" }}>
                        <button type="button" onClick={() => handleDelete(p.id)} style={styles.danger}>
                          Delete
                        </button>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr>
                        <td colSpan={7} style={{ padding: "0.9rem 0.9rem", background: "#0c0c0c" }}>
                          <div style={{ fontWeight: 700, marginBottom: "0.6rem", color: "#fff" }}>
                            Assessments ({assessments.length})
                          </div>

                          {assessments.length === 0 ? (
                            <div style={{ color: "#bbb" }}>No assessments found for this parcel.</div>
                          ) : (
                            <div style={{ border: "1px solid #222", borderRadius: 10, overflow: "hidden" }}>
                              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                <thead style={{ background: "#141414" }}>
                                  <tr>
                                    <th style={styles.thBase}>Created</th>
                                    <th style={styles.thBase}>Tax year</th>
                                    <th style={{ ...styles.thBase, textAlign: "right" }}>Land</th>
                                    <th style={{ ...styles.thBase, textAlign: "right" }}>Building</th>
                                    <th style={{ ...styles.thBase, textAlign: "right" }}>Total assessed</th>
                                    <th style={{ ...styles.thBase, textAlign: "right" }}>Market value</th>
                                  </tr>
                                </thead>
                                <tbody style={{ background: "#0f0f0f" }}>
                                  {assessments.map((a) => (
                                    <tr key={a.id}>
                                      <td style={{ ...styles.tdBase, color: "#ddd" }}>{fmtDateTime(a.createdAt)}</td>
                                      <td style={styles.tdBase}>{a.taxYear}</td>
                                      <td style={styles.num}>{fmtMoney(a.landValue)}</td>
                                      <td style={styles.num}>{fmtMoney(a.buildingValue)}</td>
                                      <td style={styles.num}>{fmtMoney(a.totalAssessedValue)}</td>
                                      <td style={styles.num}>{a.marketValueEstimate == null ? "-" : fmtMoney(a.marketValueEstimate)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && results.length === 0 && !error && (
        <p style={{ color: "#888" }}>No parcels loaded yet. Try a search.</p>
      )}
    </div>
  );
}

////////////////////////////////////////////////////
// import { useState } from "react";
// import {
//   searchParcels,
//   deleteParcel,
//   getParcelAssessments, // ✅ must exist in client.ts
//   ParcelSummaryDto,
//   AssessmentDto,        // ✅ must exist in client.ts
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

//   const fmtMoney = (n: number) =>
//     `$${Number.isFinite(n) ? n.toLocaleString() : "0"}`;

//   const cell = (align: "left" | "right" | "center" = "left"): React.CSSProperties => ({
//     padding: "0.45rem 0.5rem",
//     textAlign: align,
//     verticalAlign: "top",
//   });

//   const th = (align: "left" | "right" | "center" = "left"): React.CSSProperties => ({
//     borderBottom: "1px solid #444",
//     textAlign: align,
//     padding: "0.5rem",
//     fontWeight: 700,
//     whiteSpace: "nowrap",
//   });

//   const btnBase: React.CSSProperties = {
//     padding: "0.25rem 0.65rem",
//     border: "none",
//     borderRadius: 4,
//     cursor: "pointer",
//     fontWeight: 600,
//     lineHeight: 1.1,
//   };

//   return (
//     <div style={{ maxWidth: 1200, margin: "2rem auto", fontFamily: "system-ui" }}>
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
//           style={{ marginLeft: "0.5rem", padding: "0.35rem 0.95rem" }}
//         >
//           {loading ? "Searching..." : "Search"}
//         </button>
//       </form>

//       {error && <div style={{ color: "red", marginBottom: "0.75rem" }}>Error: {error}</div>}

//       {results.length > 0 && (
//         <table
//           style={{
//             borderCollapse: "collapse",
//             width: "100%",
//             fontSize: "0.95rem",
//             tableLayout: "fixed",
//           }}
//         >
//           {/* ✅ Fixed column widths to keep alignment consistent */}
//           <colgroup>
//             <col style={{ width: "140px" }} /> {/* Parcel # */}
//             <col />                             {/* Address */}
//             <col style={{ width: "140px" }} /> {/* Land */}
//             <col style={{ width: "140px" }} /> {/* Building */}
//             <col style={{ width: "160px" }} /> {/* Assessed */}
//             <col style={{ width: "170px" }} /> {/* Assessments button */}
//             <col style={{ width: "120px" }} /> {/* Actions */}
//           </colgroup>

//           <thead>
//             <tr>
//               <th style={th("left")}>Parcel #</th>
//               <th style={th("left")}>Address</th>
//               <th style={th("right")}>Land (latest)</th>
//               <th style={th("right")}>Building (latest)</th>
//               <th style={th("right")}>Assessed (latest)</th>
//               <th style={th("center")}>Assessments</th>
//               <th style={th("center")}>Actions</th>
//             </tr>
//           </thead>

//           <tbody>
//             {results.map((p) => {
//               const latest = p.latestAssessment ?? null;
//               const isOpen = openRow === p.id;
//               const assessments = assessmentsById[p.id] ?? [];

//               return (
//                 <tbody key={p.id}>
//                   <tr style={{ borderBottom: "1px solid #2a2a2a" }}>
//                     <td style={cell("left")}>{p.parcelNumber}</td>

//                     {/* ✅ Address always in the Address column */}
//                     <td style={cell("left")}>{p.siteAddress}</td>

//                     <td style={cell("right")}>
//                       {latest ? fmtMoney(latest.landValue) : "-"}
//                     </td>

//                     <td style={cell("right")}>
//                       {latest ? fmtMoney(latest.buildingValue) : "-"}
//                     </td>

//                     <td style={cell("right")}>
//                       {latest ? fmtMoney(latest.assessedValue) : "-"}
//                     </td>

//                     {/* ✅ Button lives in its own dedicated column */}
//                     <td style={{ ...cell("center"), whiteSpace: "nowrap" }}>
//                       <button
//                         type="button"
//                         onClick={() => toggleAssessments(p.id)}
//                         style={{
//                           ...btnBase,
//                           background: "#2f2f2f",
//                           color: "white",
//                           border: "1px solid #666",
//                         }}
//                       >
//                         {rowLoading === p.id
//                           ? "Loading..."
//                           : isOpen
//                           ? "Hide assessments"
//                           : "View assessments"}
//                       </button>
//                     </td>

//                     {/* ✅ Delete always in Actions column */}
//                     <td style={{ ...cell("center"), whiteSpace: "nowrap" }}>
//                       <button
//                         type="button"
//                         onClick={() => handleDelete(p.id)}
//                         style={{
//                           ...btnBase,
//                           background: "#f44336",
//                           color: "white",
//                         }}
//                       >
//                         Delete
//                       </button>
//                     </td>
//                   </tr>

//                   {isOpen && (
//                     <tr>
//                       {/* ✅ must span ALL columns (7) */}
//                       <td colSpan={7} style={{ padding: "0.9rem 0.6rem", background: "#111", color: "#fff" }}>
//                         <div style={{ fontWeight: 700, marginBottom: "0.6rem" }}>
//                           Assessments ({assessments.length})
//                         </div>

//                         {assessments.length === 0 ? (
//                           <div style={{ color: "#bbb" }}>No assessments found for this parcel.</div>
//                         ) : (
//                           <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
//                             <thead>
//                               <tr>
//                                 <th style={{ ...th("left"), borderBottom: "1px solid #555" }}>Tax year</th>
//                                 <th style={{ ...th("right"), borderBottom: "1px solid #555" }}>Land</th>
//                                 <th style={{ ...th("right"), borderBottom: "1px solid #555" }}>Building</th>
//                                 <th style={{ ...th("right"), borderBottom: "1px solid #555" }}>Total assessed</th>
//                                 <th style={{ ...th("left"), borderBottom: "1px solid #555" }}>Risk band</th>
//                               </tr>
//                             </thead>
//                             <tbody>
//                               {assessments.map((a) => (
//                                 <tr key={a.id}>
//                                   <td style={cell("left")}>{a.taxYear}</td>
//                                   <td style={cell("right")}>{fmtMoney(a.landValue)}</td>
//                                   <td style={cell("right")}>{fmtMoney(a.buildingValue)}</td>
//                                   <td style={cell("right")}>{fmtMoney(a.assessedValue)}</td>
//                                   <td style={cell("left")}>{a.riskBand ?? "-"}</td>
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

