// frontend/src/pages/ParcelLookupPage.tsx
import { useEffect, useMemo, useState } from "react";
import {
  deleteParcel,
  getParcel,
  ParcelDetailDto,
  ParcelSummaryDto,
  searchParcels,
} from "../api/client";

type TabKey = "overview" | "assessments" | "sales" | "owner" | "jurisdiction";

export function ParcelLookupPage() {
  const [query, setQuery] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [results, setResults] = useState<ParcelSummaryDto[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ParcelDetailDto | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [tab, setTab] = useState<TabKey>("overview");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = query.trim();
    if (!trimmed) {
      setError("Please enter a parcel number, address, or ID.");
      return;
    }

    try {
      setLoadingSearch(true);
      const data = await searchParcels(trimmed);

      setResults(data ?? []);
      setSelectedId(null);
      setSelectedDetail(null);
      setTab("overview");

      if (!data || data.length === 0) setError("No parcels found for that query.");
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error contacting the API.");
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this parcel (and its assessments/sales)?")) return;

    try {
      await deleteParcel(id);
      setResults((cur) => cur.filter((p) => p.id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        setSelectedDetail(null);
        setTab("overview");
      }
    } catch (err: any) {
      alert(err?.message ?? "Failed to delete parcel.");
    }
  };

  // Load parcel details when a row is selected
  useEffect(() => {
    if (!selectedId) return;

    setLoadingDetail(true);
    setError(null);

    getParcel(selectedId)
      .then((dto) => setSelectedDetail(dto))
      .catch((e: any) => {
        setSelectedDetail(null);
        setError(e?.message ?? "Failed to load parcel details.");
      })
      .finally(() => setLoadingDetail(false));
  }, [selectedId]);

  const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

  const latestAssessment = useMemo(() => {
    const list = selectedDetail?.assessments ?? [];
    if (list.length === 0) return null;

    // Prefer newest by createdAt if present, else by taxYear
    const copy = [...list];
    copy.sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : NaN;
      const db = b.createdAt ? new Date(b.createdAt).getTime() : NaN;

      if (!isNaN(da) && !isNaN(db)) return db - da;
      return b.taxYear - a.taxYear;
    });
    return copy[0];
  }, [selectedDetail]);

  const lastSale = useMemo(() => {
    const list = selectedDetail?.sales ?? [];
    if (list.length === 0) return null;

    const copy = [...list];
    copy.sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime());
    return copy[0];
  }, [selectedDetail]);

  const styles = useMemo(() => {
    const card: React.CSSProperties = {
      border: "1px solid #222",
      borderRadius: 12,
      background: "#0f0f0f",
      padding: 16,
    };

    const th: React.CSSProperties = {
      textAlign: "left",
      fontWeight: 700,
      color: "#ddd",
      borderBottom: "1px solid #222",
      padding: "10px 10px",
      whiteSpace: "nowrap",
    };

    const td: React.CSSProperties = {
      color: "#eee",
      borderBottom: "1px solid #1e1e1e",
      padding: "10px 10px",
      verticalAlign: "top",
    };

    const tabBtn = (active: boolean): React.CSSProperties => ({
      padding: "0.5rem 0.85rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: active ? "#ffffff" : "#151515",
      color: active ? "#000" : "#fff",
      cursor: "pointer",
      fontWeight: 700,
      letterSpacing: 0.2,
    });

    return { card, th, td, tabBtn };
  }, []);

  return (
    <div style={{ marginTop: 10 }}>
      {/* Search */}
      <div style={{ ...styles.card, padding: 18 }}>
        <h2 style={{ margin: 0, fontSize: 26 }}>Parcel Search</h2>
        <div style={{ color: "#bdbdbd", marginTop: 6 }}>
          Search by parcel number, site address, or GUID.
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}
        >
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span style={{ color: "#e7e7e7", fontWeight: 700 }}>Query:</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="123-456-789 or 123 Main St"
              style={{
                width: 420,
                maxWidth: "75vw",
                padding: "0.55rem 0.7rem",
                borderRadius: 10,
                border: "1px solid #2a2a2a",
                background: "#0b0b0b",
                color: "#fff",
                outline: "none",
              }}
            />
          </label>

          <button
            type="submit"
            disabled={loadingSearch}
            style={{
              padding: "0.58rem 1rem",
              borderRadius: 10,
              border: "1px solid #2a2a2a",
              background: loadingSearch ? "#2a2a2a" : "#1c1c1c",
              color: "#fff",
              cursor: loadingSearch ? "default" : "pointer",
              fontWeight: 800,
            }}
          >
            {loadingSearch ? "Searching..." : "Search"}
          </button>
        </form>

        {error && (
          <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 700 }}>
            Error: {error}
          </div>
        )}
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div style={{ ...styles.card, marginTop: 14, padding: 0, overflow: "hidden" }}>
          <div style={{ padding: 16, borderBottom: "1px solid #222" }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>Results</div>
            <div style={{ color: "#bdbdbd", marginTop: 6 }}>
              Click a row to load parcel details and open tabs.
            </div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#0c0c0c" }}>
                <th style={styles.th}>Parcel #</th>
                <th style={styles.th}>Address</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Land (latest)</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Building (latest)</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Assessed (latest)</th>
                <th style={{ ...styles.th, textAlign: "center" }}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {results.map((p) => {
                const a = p.latestAssessment ?? null;
                const isSelected = selectedId === p.id;

                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    style={{
                      background: isSelected ? "#141414" : "#101010",
                      cursor: "pointer",
                    }}
                    title="Click to select and load parcel tabs"
                  >
                    <td style={styles.td}>{p.parcelNumber}</td>
                    <td style={styles.td}>{p.siteAddress}</td>
                    <td style={{ ...styles.td, textAlign: "right" }}>{a ? money(a.landValue) : "—"}</td>
                    <td style={{ ...styles.td, textAlign: "right" }}>{a ? money(a.buildingValue) : "—"}</td>
                    <td style={{ ...styles.td, textAlign: "right" }}>{a ? money(a.assessedValue) : "—"}</td>
                    <td
                      style={{ ...styles.td, textAlign: "center" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        style={{
                          padding: "0.35rem 0.8rem",
                          borderRadius: 10,
                          border: "1px solid #b71c1c",
                          background: "#e53935",
                          color: "#fff",
                          cursor: "pointer",
                          fontWeight: 800,
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loadingSearch && results.length === 0 && !error && (
        <div style={{ marginTop: 14, color: "#9b9b9b" }}>No parcels loaded yet. Try a search.</div>
      )}

      {/* Tabs panel */}
      {selectedId && (
        <div style={{ ...styles.card, marginTop: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>
                Selected parcel
              </div>
              <div style={{ color: "#bdbdbd", marginTop: 6 }}>
                Parcel ID: <code style={{ color: "#fff" }}>{selectedId}</code>
              </div>
            </div>

            <div style={{ color: "#bdbdbd", marginTop: 6 }}>
              {loadingDetail ? "Loading details..." : selectedDetail ? "Details loaded" : "No details loaded"}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            {(["overview", "assessments", "sales", "owner", "jurisdiction"] as TabKey[]).map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} style={styles.tabBtn(tab === k)}>
                {k[0].toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 14 }}>
            {loadingDetail && (
              <div style={{ color: "#d8d8d8" }}>Loading…</div>
            )}

            {!loadingDetail && !selectedDetail && (
              <div style={{ color: "#ff7b7b", fontWeight: 700 }}>
                Could not load parcel details. Check `GET /api/parcels/{'{id}'}` in Swagger.
              </div>
            )}

            {!loadingDetail && selectedDetail && (
              <>
                {tab === "overview" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div style={{ ...styles.card, background: "#0b0b0b" }}>
                      <div style={{ fontWeight: 900, fontSize: 16 }}>Parcel</div>
                      <div style={{ marginTop: 10 }}>
                        Parcel #: <strong>{selectedDetail.parcelNumber}</strong>
                      </div>
                      <div style={{ marginTop: 6 }}>
                        Address: <strong>{selectedDetail.siteAddress}</strong>
                      </div>
                      <div style={{ marginTop: 6 }}>
                        Land area: <strong>{Number(selectedDetail.landAreaSqFt).toLocaleString()}</strong> sq ft
                      </div>
                      <div style={{ marginTop: 6 }}>
                        Lat/Lon: <strong>{selectedDetail.latitude ?? "—"} / {selectedDetail.longitude ?? "—"}</strong>
                      </div>
                    </div>

                    <div style={{ ...styles.card, background: "#0b0b0b" }}>
                      <div style={{ fontWeight: 900, fontSize: 16 }}>Latest signals</div>

                      <div style={{ marginTop: 10, fontWeight: 800 }}>Assessment</div>
                      {latestAssessment ? (
                        <div style={{ marginTop: 6 }}>
                          <div>Tax year: <strong>{latestAssessment.taxYear}</strong></div>
                          <div>Land: <strong>{money(latestAssessment.landValue)}</strong></div>
                          <div>Building: <strong>{money(latestAssessment.buildingValue)}</strong></div>
                          <div>Total: <strong>{money(latestAssessment.assessedValue)}</strong></div>
                        </div>
                      ) : (
                        <div style={{ marginTop: 6, color: "#bdbdbd" }}>No assessments recorded.</div>
                      )}

                      <div style={{ marginTop: 14, fontWeight: 800 }}>Sale</div>
                      {lastSale ? (
                        <div style={{ marginTop: 6 }}>
                          <div>Date: <strong>{new Date(lastSale.saleDate).toLocaleDateString()}</strong></div>
                          <div>Price: <strong>{money(lastSale.salePrice)}</strong></div>
                          <div>Ratio: <strong>{lastSale.salesRatio ?? "—"}</strong></div>
                        </div>
                      ) : (
                        <div style={{ marginTop: 6, color: "#bdbdbd" }}>No sales recorded.</div>
                      )}
                    </div>
                  </div>
                )}

                {tab === "assessments" && (
                  <div style={{ ...styles.card, background: "#0b0b0b" }}>
                    <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 10 }}>
                      Assessments ({selectedDetail.assessments.length})
                    </div>

                    {selectedDetail.assessments.length === 0 ? (
                      <div style={{ color: "#bdbdbd" }}>No assessments recorded.</div>
                    ) : (
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr>
                            <th style={styles.th}>Tax year</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Land</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Building</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
                            <th style={styles.th}>Created</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...selectedDetail.assessments]
                            .sort((a, b) => {
                              const da = a.createdAt ? new Date(a.createdAt).getTime() : NaN;
                              const db = b.createdAt ? new Date(b.createdAt).getTime() : NaN;
                              if (!isNaN(da) && !isNaN(db)) return db - da;
                              return b.taxYear - a.taxYear;
                            })
                            .map((a) => (
                              <tr key={a.id}>
                                <td style={styles.td}>{a.taxYear}</td>
                                <td style={{ ...styles.td, textAlign: "right" }}>{money(a.landValue)}</td>
                                <td style={{ ...styles.td, textAlign: "right" }}>{money(a.buildingValue)}</td>
                                <td style={{ ...styles.td, textAlign: "right" }}>{money(a.assessedValue)}</td>
                                <td style={styles.td}>
                                  {a.createdAt ? new Date(a.createdAt).toLocaleString() : "—"}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {tab === "sales" && (
                  <div style={{ ...styles.card, background: "#0b0b0b" }}>
                    <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 10 }}>
                      Sales ({selectedDetail.sales.length})
                    </div>

                    {selectedDetail.sales.length === 0 ? (
                      <div style={{ color: "#bdbdbd" }}>No sales recorded.</div>
                    ) : (
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr>
                            <th style={styles.th}>Date</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Sale price</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Ratio</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...selectedDetail.sales]
                            .sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime())
                            .map((s) => (
                              <tr key={s.id}>
                                <td style={styles.td}>{new Date(s.saleDate).toLocaleDateString()}</td>
                                <td style={{ ...styles.td, textAlign: "right" }}>{money(s.salePrice)}</td>
                                <td style={{ ...styles.td, textAlign: "right" }}>{s.salesRatio ?? "—"}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {tab === "owner" && (
                  <div style={{ ...styles.card, background: "#0b0b0b" }}>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>Owner</div>
                    <div style={{ marginTop: 10 }}>
                      Name: <strong>{selectedDetail.ownerName ?? "—"}</strong>
                    </div>
                    <div style={{ marginTop: 6 }}>
                      Owner ID: <strong>{selectedDetail.ownerId ?? "—"}</strong>
                    </div>
                  </div>
                )}

                {tab === "jurisdiction" && (
                  <div style={{ ...styles.card, background: "#0b0b0b" }}>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>Jurisdiction</div>
                    <div style={{ marginTop: 10 }}>
                      Name: <strong>{selectedDetail.jurisdictionName ?? "—"}</strong>
                    </div>
                    <div style={{ marginTop: 6 }}>
                      Jurisdiction ID: <strong>{selectedDetail.jurisdictionId ?? "—"}</strong>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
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
