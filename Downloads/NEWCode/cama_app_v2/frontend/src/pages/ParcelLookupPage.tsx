
// frontend/src/pages/ParcelLookupPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  getAssessmentsByParcel,
  getParcel,
  getSalesByParcel,
  searchParcels,
  type AssessmentDto,
  type ParcelDetailDto,
  type ParcelSummaryDto,
  type SaleDto
} from "../api/client";

import { ParcelMap } from "../components/ParcelMap";

type TabKey = "overview" | "assessments" | "sales" | "jurisdiction" | "map";

function money(n: number) {
  const val = Number.isFinite(n) ? n : 0;
  try {
    return val.toLocaleString(undefined, { style: "currency", currency: "USD" });
  } catch {
    return `$${val.toLocaleString()}`;
  }
}

function pct(n: number) {
  const val = Number.isFinite(n) ? n : 0;
  return `${(val * 100).toFixed(2)}%`;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toCsv(rows: Record<string, any>[]) {
  if (!rows.length) return "";
  const header = Object.keys(rows[0]);
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      header.map((k) => `"${String(r[k] ?? "").replaceAll('"', '""')}"`).join(",")
    )
  ];
  return lines.join("\n");
}

export function ParcelLookupPage() {
  const [query, setQuery] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  const [detail, setDetail] = useState<ParcelDetailDto | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [tab, setTab] = useState<TabKey>("overview");

  const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
  const [loadingAssessments, setLoadingAssessments] = useState(false);

  const [sales, setSales] = useState<SaleDto[]>([]);
  const [loadingSales, setLoadingSales] = useState(false);

  const styles = useMemo(() => {
    const btn: React.CSSProperties = {
      padding: "0.55rem 0.85rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: "#1c1c1c",
      color: "#fff",
      fontWeight: 900,
      cursor: "pointer"
    };

    const btnGhost: React.CSSProperties = {
      ...btn,
      background: "#121212",
      border: "1px solid #333",
      fontWeight: 800
    };

    const input: React.CSSProperties = {
      width: 520,
      maxWidth: "75vw",
      padding: "0.55rem 0.7rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: "#0b0b0b",
      color: "#fff",
      outline: "none"
    };

    const card: React.CSSProperties = {
      border: "1px solid #222",
      borderRadius: 14,
      background: "#0b0b0b",
      padding: 14
    };

    const tabBtn = (active: boolean): React.CSSProperties => ({
      padding: "0.45rem 0.8rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: active ? "#ffffff" : "#151515",
      color: active ? "#000" : "#fff",
      fontWeight: 900,
      cursor: "pointer"
    });

    const th: React.CSSProperties = {
      textAlign: "left",
      padding: "10px 10px",
      color: "#d6d6d6",
      borderBottom: "1px solid #222",
      fontWeight: 900,
      whiteSpace: "nowrap"
    };

    const td: React.CSSProperties = {
      padding: "10px 10px",
      borderBottom: "1px solid #1a1a1a",
      color: "#f1f1f1",
      verticalAlign: "top"
    };

    return { btn, btnGhost, input, card, tabBtn, th, td };
  }, []);

  async function doSearch() {
    setError(null);
    const q = query.trim();
    if (!q) return setError("Enter a parcel number, site address, or GUID.");

    try {
      setLoadingSearch(true);
      const data = await searchParcels(q);

      setParcels(data ?? []);
      const firstId = data?.[0]?.id ?? "";

      setSelectedId(firstId);
      setDetail(null);
      setAssessments([]);
      setSales([]);
      setTab("overview");

      if (!data || data.length === 0) setError("No parcels found for that query.");
    } catch (e: any) {
      setError(e?.message ?? "Search failed.");
    } finally {
      setLoadingSearch(false);
    }
  }

  // Load parcel detail when selectedId changes
  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!selectedId) return;

      setError(null);
      setLoadingDetail(true);

      try {
        const d = await getParcel(selectedId);
        if (!cancelled) setDetail(d);
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Failed to load parcel detail.");
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  async function loadAssessments() {
    if (!selectedId) return;
    setError(null);

    try {
      setLoadingAssessments(true);
      const data = await getAssessmentsByParcel(selectedId);
      setAssessments(data ?? []);
      setTab("assessments");
    } catch (e: any) {
      setError(e?.message ?? "Failed to load assessments.");
    } finally {
      setLoadingAssessments(false);
    }
  }

  async function loadSales() {
    if (!selectedId) return;
    setError(null);

    try {
      setLoadingSales(true);
      const data = await getSalesByParcel(selectedId);
      setSales(data ?? []);
      setTab("sales");
    } catch (e: any) {
      setError(e?.message ?? "Failed to load sales.");
    } finally {
      setLoadingSales(false);
    }
  }

  const selected = parcels.find((p) => p.id === selectedId) ?? null;
  const latestAssessment = selected?.latestAssessment ?? null;

  const jurisdictionPayload = useMemo(() => {
    if (!selectedId) return null;
    return {
      parcelId: selectedId,
      parcelNumber: selected?.parcelNumber ?? detail?.parcelNumber ?? null,
      siteAddress: selected?.siteAddress ?? detail?.siteAddress ?? null,
      jurisdictionId: detail?.jurisdictionId ?? null,
      jurisdictionName: detail?.jurisdiction ?? selected?.jurisdictionName ?? null
    };
  }, [selectedId, selected?.parcelNumber, selected?.siteAddress, selected?.jurisdictionName, detail]);

  return (
    <div>
      <h2 style={{ margin: 0, fontSize: 28 }}>CAMA Parcel Viewer</h2>
      <div style={{ color: "#bdbdbd", marginTop: 6 }}>
        Search by parcel number, site address, or GUID.
      </div>

      <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ fontWeight: 900, fontSize: 18 }}>Query:</div>
        <input
          style={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="P-1001 or 123 Main St or a GUID"
          onKeyDown={(e) => {
            if (e.key === "Enter") doSearch();
          }}
        />
        <button style={styles.btn} onClick={doSearch} disabled={loadingSearch}>
          {loadingSearch ? "Searching..." : "Search"}
        </button>
      </div>

      {error && (
        <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 800 }}>
          Error: {error}
        </div>
      )}

      <div style={{ marginTop: 16, ...styles.card }}>
        <div style={{ fontWeight: 900, marginBottom: 8 }}>Results</div>

        {parcels.length === 0 ? (
          <div style={{ color: "#bdbdbd" }}>No parcels loaded yet. Try a search.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={styles.th}>Parcel #</th>
                  <th style={styles.th}>Address</th>
                  <th style={{ ...styles.th, textAlign: "right" }}>Land area (sq ft)</th>
                </tr>
              </thead>
              <tbody>
                {parcels.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => {
                      setSelectedId(p.id);
                      setTab("overview");
                    }}
                    style={{
                      cursor: "pointer",
                      background: p.id === selectedId ? "#111" : "transparent"
                    }}
                  >
                    <td style={styles.td}>{p.parcelNumber}</td>
                    <td style={styles.td}>{p.siteAddress}</td>
                    <td style={{ ...styles.td, textAlign: "right" }}>
                      {Number(p.landAreaSqFt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: 8, color: "#bdbdbd" }}>
              Click a row to load parcel details, assessments, sales, jurisdiction, or view on map.
            </div>
          </div>
        )}
      </div>

      {selectedId && (
        <div style={{ marginTop: 14, ...styles.card }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontWeight: 900, marginBottom: 2 }}>Selected parcel</div>
              <div style={{ color: "#bdbdbd" }}>Parcel ID: {selectedId}</div>
            </div>
            <div style={{ color: "#bdbdbd" }}>
              {loadingDetail ? "Loading..." : detail ? "Loaded" : "Not loaded"}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <button style={styles.tabBtn(tab === "overview")} onClick={() => setTab("overview")}>
              Overview
            </button>

            <button style={styles.tabBtn(tab === "assessments")} onClick={loadAssessments}>
              {loadingAssessments ? "Loading..." : "Assessments"}
            </button>

            <button style={styles.tabBtn(tab === "sales")} onClick={loadSales}>
              {loadingSales ? "Loading..." : "Sales"}
            </button>

            <button style={styles.tabBtn(tab === "jurisdiction")} onClick={() => setTab("jurisdiction")}>
              Jurisdiction
            </button>

            <button style={styles.tabBtn(tab === "map")} onClick={() => setTab("map")}>
              Map
            </button>
          </div>

          {tab === "overview" && (
            <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={styles.card}>
                <div style={{ fontWeight: 900, marginBottom: 8 }}>Parcel</div>
                <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
                  <div>Parcel #: {selected?.parcelNumber ?? detail?.parcelNumber ?? "—"}</div>
                  <div>Address: {selected?.siteAddress ?? detail?.siteAddress ?? "—"}</div>
                  <div>
                    Land area:{" "}
                    {selected
                      ? Number(selected.landAreaSqFt).toLocaleString()
                      : detail
                      ? Number(detail.landAreaSqFt).toLocaleString()
                      : "—"}{" "}
                    sq ft
                  </div>
                  <div>
                    Lat/Lon:{" "}
                    {selected?.latitude != null && selected?.longitude != null
                      ? `${selected.latitude} / ${selected.longitude}`
                      : detail?.latitude != null && detail?.longitude != null
                      ? `${detail.latitude} / ${detail.longitude}`
                      : "—"}
                  </div>
                </div>
              </div>

              <div style={styles.card}>
                <div style={{ fontWeight: 900, marginBottom: 8 }}>Latest Assessment</div>
                {latestAssessment ? (
                  <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
                    <div>Tax year: {latestAssessment.taxYear}</div>
                    <div>Land: {money(Number(latestAssessment.landValue))}</div>
                    <div>Building: {money(Number(latestAssessment.buildingValue))}</div>
                    <div>Total: {money(Number(latestAssessment.assessedValue))}</div>
                  </div>
                ) : (
                  <div style={{ color: "#bdbdbd" }}>No latest assessment on this parcel.</div>
                )}
              </div>
            </div>
          )}

          {tab === "assessments" && (
            <div style={{ marginTop: 14 }}>
              {assessments.length === 0 ? (
                <div style={{ color: "#bdbdbd" }}>No assessments found for this parcel.</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <button
                      style={styles.btnGhost}
                      onClick={() =>
                        downloadBlob(
                          `assessments_${selected?.parcelNumber ?? selectedId}.json`,
                          JSON.stringify(assessments, null, 2),
                          "application/json"
                        )
                      }
                    >
                      Download JSON
                    </button>
                    <button
                      style={styles.btnGhost}
                      onClick={() =>
                        downloadBlob(
                          `assessments_${selected?.parcelNumber ?? selectedId}.csv`,
                          toCsv(assessments),
                          "text/csv"
                        )
                      }
                    >
                      Download CSV
                    </button>
                  </div>

                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Tax year</th>
                        <th style={styles.th}>Land</th>
                        <th style={styles.th}>Building</th>
                        <th style={styles.th}>Assessed</th>
                        <th style={styles.th}>Created</th>
                        <th style={styles.th}>Market est.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...assessments]
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .map((a) => (
                          <tr key={a.id}>
                            <td style={styles.td}>{a.taxYear}</td>
                            <td style={styles.td}>{money(a.landValue)}</td>
                            <td style={styles.td}>{money(a.buildingValue)}</td>
                            <td style={styles.td}>{money(a.assessedValue)}</td>
                            <td style={styles.td}>{new Date(a.createdAt).toLocaleString()}</td>
                            <td style={styles.td}>
                              {a.marketValueEstimate != null ? money(Number(a.marketValueEstimate)) : "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "sales" && (
            <div style={{ marginTop: 14 }}>
              {sales.length === 0 ? (
                <div style={{ color: "#bdbdbd" }}>No sales found for this parcel.</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <button
                      style={styles.btnGhost}
                      onClick={() =>
                        downloadBlob(
                          `sales_${selected?.parcelNumber ?? selectedId}.json`,
                          JSON.stringify(sales, null, 2),
                          "application/json"
                        )
                      }
                    >
                      Download JSON
                    </button>
                    <button
                      style={styles.btnGhost}
                      onClick={() =>
                        downloadBlob(
                          `sales_${selected?.parcelNumber ?? selectedId}.csv`,
                          toCsv(sales),
                          "text/csv"
                        )
                      }
                    >
                      Download CSV
                    </button>
                  </div>

                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Sale date</th>
                        <th style={styles.th}>Sale price</th>
                        <th style={styles.th}>Assessment/Sale</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...sales]
                        .sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime())
                        .map((s) => (
                          <tr key={s.id}>
                            <td style={styles.td}>{new Date(s.saleDate).toLocaleDateString()}</td>
                            <td style={styles.td}>{money(s.salePrice)}</td>
                            <td style={styles.td}>{pct(s.assessmentToSaleRatio)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>

                  <div style={{ marginTop: 10, color: "#bdbdbd" }}>
                    Ratio uses the latest assessment for the parcel divided by sale price.
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "jurisdiction" && (
            <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={styles.card}>
                <div style={{ fontWeight: 900, marginBottom: 8 }}>Jurisdiction</div>

                <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
                  <div>Jurisdiction name: {detail?.jurisdiction ?? selected?.jurisdictionName ?? "—"}</div>
                  <div>Jurisdiction ID: {detail?.jurisdictionId ?? "—"}</div>
                </div>

                <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    style={styles.btnGhost}
                    onClick={() => {
                      if (!jurisdictionPayload) return;
                      downloadBlob(
                        `jurisdiction_${selected?.parcelNumber ?? selectedId}.json`,
                        JSON.stringify(jurisdictionPayload, null, 2),
                        "application/json"
                      );
                    }}
                    disabled={!jurisdictionPayload}
                  >
                    Download JSON
                  </button>

                  <button
                    style={styles.btnGhost}
                    onClick={() => {
                      if (!jurisdictionPayload) return;
                      downloadBlob(
                        `jurisdiction_${selected?.parcelNumber ?? selectedId}.csv`,
                        toCsv([jurisdictionPayload]),
                        "text/csv"
                      );
                    }}
                    disabled={!jurisdictionPayload}
                  >
                    Download CSV
                  </button>
                </div>
              </div>

              <div style={styles.card}>
                <div style={{ fontWeight: 900, marginBottom: 8 }}>Parcel Context</div>
                <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
                  <div>Parcel #: {selected?.parcelNumber ?? detail?.parcelNumber ?? "—"}</div>
                  <div>Address: {selected?.siteAddress ?? detail?.siteAddress ?? "—"}</div>
                  <div>
                    Land area:{" "}
                    {selected
                      ? Number(selected.landAreaSqFt).toLocaleString()
                      : detail
                      ? Number(detail.landAreaSqFt).toLocaleString()
                      : "—"}{" "}
                    sq ft
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "map" && (
            <div style={{ marginTop: 14 }}>
              <div style={{ color: "#bdbdbd", marginBottom: 10 }}>
                Pan/zoom to load parcels. Click a point to see a tooltip with the latest info.
              </div>
              <ParcelMap />
            </div>
          )}
        </div>
      )}
    </div>
  );
}




///////////////////////////////////////////////////////////////////
// // frontend/src/pages/ParcelLookupPage.tsx
// import React, { useEffect, useMemo, useState } from "react";
// import {
//   getAssessmentsByParcel,
//   getParcel,
//   getSalesByParcel,
//   searchParcels,
//   type AssessmentDto,
//   type ParcelDetailDto,
//   type ParcelSummaryDto,
//   type SaleDto
// } from "../api/client";

// type TabKey = "overview" | "assessments" | "sales" | "jurisdiction";

// function money(n: number) {
//   const val = Number.isFinite(n) ? n : 0;
//   try {
//     return val.toLocaleString(undefined, { style: "currency", currency: "USD" });
//   } catch {
//     return `$${val.toLocaleString()}`;
//   }
// }

// function pct(n: number) {
//   const val = Number.isFinite(n) ? n : 0;
//   return `${(val * 100).toFixed(2)}%`;
// }

// function downloadBlob(filename: string, content: string, mime: string) {
//   const blob = new Blob([content], { type: mime });
//   const url = URL.createObjectURL(blob);
//   const a = document.createElement("a");
//   a.href = url;
//   a.download = filename;
//   document.body.appendChild(a);
//   a.click();
//   a.remove();
//   URL.revokeObjectURL(url);
// }

// function toCsv(rows: Record<string, any>[]) {
//   if (!rows.length) return "";
//   const header = Object.keys(rows[0]);
//   const lines = [
//     header.join(","),
//     ...rows.map((r) =>
//       header.map((k) => `"${String(r[k] ?? "").replaceAll('"', '""')}"`).join(",")
//     )
//   ];
//   return lines.join("\n");
// }

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loadingSearch, setLoadingSearch] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
//   const [selectedId, setSelectedId] = useState<string>("");

//   const [detail, setDetail] = useState<ParcelDetailDto | null>(null);
//   const [loadingDetail, setLoadingDetail] = useState(false);

//   const [tab, setTab] = useState<TabKey>("overview");

//   const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
//   const [loadingAssessments, setLoadingAssessments] = useState(false);

//   const [sales, setSales] = useState<SaleDto[]>([]);
//   const [loadingSales, setLoadingSales] = useState(false);

//   const styles = useMemo(() => {
//     const btn: React.CSSProperties = {
//       padding: "0.55rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#1c1c1c",
//       color: "#fff",
//       fontWeight: 900,
//       cursor: "pointer"
//     };

//     const btnGhost: React.CSSProperties = {
//       ...btn,
//       background: "#121212",
//       border: "1px solid #333",
//       fontWeight: 800
//     };

//     const input: React.CSSProperties = {
//       width: 520,
//       maxWidth: "75vw",
//       padding: "0.55rem 0.7rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#0b0b0b",
//       color: "#fff",
//       outline: "none"
//     };

//     const card: React.CSSProperties = {
//       border: "1px solid #222",
//       borderRadius: 14,
//       background: "#0b0b0b",
//       padding: 14
//     };

//     const tabBtn = (active: boolean): React.CSSProperties => ({
//       padding: "0.45rem 0.8rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: active ? "#ffffff" : "#151515",
//       color: active ? "#000" : "#fff",
//       fontWeight: 900,
//       cursor: "pointer"
//     });

//     const th: React.CSSProperties = {
//       textAlign: "left",
//       padding: "10px 10px",
//       color: "#d6d6d6",
//       borderBottom: "1px solid #222",
//       fontWeight: 900,
//       whiteSpace: "nowrap"
//     };

//     const td: React.CSSProperties = {
//       padding: "10px 10px",
//       borderBottom: "1px solid #1a1a1a",
//       color: "#f1f1f1",
//       verticalAlign: "top"
//     };

//     return { btn, btnGhost, input, card, tabBtn, th, td };
//   }, []);

//   async function doSearch() {
//     setError(null);
//     const q = query.trim();
//     if (!q) return setError("Enter a parcel number, site address, or GUID.");

//     try {
//       setLoadingSearch(true);
//       const data = await searchParcels(q);

//       setParcels(data ?? []);
//       const firstId = data?.[0]?.id ?? "";

//       setSelectedId(firstId);
//       setDetail(null);

//       setAssessments([]);
//       setSales([]);

//       setTab("overview");

//       if (!data || data.length === 0) {
//         setError("No parcels found for that query.");
//       }
//     } catch (e: any) {
//       setError(e?.message ?? "Search failed.");
//     } finally {
//       setLoadingSearch(false);
//     }
//   }

//   // Load parcel detail when selectedId changes
//   useEffect(() => {
//     let cancelled = false;

//     async function load() {
//       if (!selectedId) return;

//       setError(null);
//       setLoadingDetail(true);

//       try {
//         const d = await getParcel(selectedId);
//         if (!cancelled) setDetail(d);
//       } catch (e: any) {
//         if (!cancelled) setError(e?.message ?? "Failed to load parcel detail.");
//       } finally {
//         if (!cancelled) setLoadingDetail(false);
//       }
//     }

//     load();
//     return () => {
//       cancelled = true;
//     };
//   }, [selectedId]);

//   async function loadAssessments() {
//     if (!selectedId) return;
//     setError(null);

//     try {
//       setLoadingAssessments(true);
//       const data = await getAssessmentsByParcel(selectedId);
//       setAssessments(data ?? []);
//       setTab("assessments");
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load assessments.");
//     } finally {
//       setLoadingAssessments(false);
//     }
//   }

//   async function loadSales() {
//     if (!selectedId) return;
//     setError(null);

//     try {
//       setLoadingSales(true);
//       const data = await getSalesByParcel(selectedId);
//       setSales(data ?? []);
//       setTab("sales");
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load sales.");
//     } finally {
//       setLoadingSales(false);
//     }
//   }

//   const selected = parcels.find((p) => p.id === selectedId) ?? null;
//   const latestAssessment = selected?.latestAssessment ?? null;

//   const jurisdictionPayload = useMemo(() => {
//     if (!selectedId) return null;
//     return {
//       parcelId: selectedId,
//       parcelNumber: selected?.parcelNumber ?? detail?.parcelNumber ?? null,
//       siteAddress: selected?.siteAddress ?? detail?.siteAddress ?? null,
//       jurisdictionId: detail?.jurisdictionId ?? null,
//       jurisdictionName: detail?.jurisdiction ?? selected?.jurisdictionName ?? null
//     };
//   }, [selectedId, selected?.parcelNumber, selected?.siteAddress, selected?.jurisdictionName, detail]);

//   return (
//     <div>
//       <h2 style={{ margin: 0, fontSize: 28 }}>CAMA Parcel Viewer</h2>
//       <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//         Search by parcel number, site address, or GUID.
//       </div>

//       <div
//         style={{
//           marginTop: 14,
//           display: "flex",
//           gap: 10,
//           flexWrap: "wrap",
//           alignItems: "center"
//         }}
//       >
//         <div style={{ fontWeight: 900, fontSize: 18 }}>Query:</div>
//         <input
//           style={styles.input}
//           value={query}
//           onChange={(e) => setQuery(e.target.value)}
//           placeholder="P-1001 or 123 Main St or a GUID"
//           onKeyDown={(e) => {
//             if (e.key === "Enter") doSearch();
//           }}
//         />
//         <button style={styles.btn} onClick={doSearch} disabled={loadingSearch}>
//           {loadingSearch ? "Searching..." : "Search"}
//         </button>
//       </div>

//       {error && (
//         <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 800 }}>
//           Error: {error}
//         </div>
//       )}

//       <div style={{ marginTop: 16, ...styles.card }}>
//         <div style={{ fontWeight: 900, marginBottom: 8 }}>Results</div>

//         {parcels.length === 0 ? (
//           <div style={{ color: "#bdbdbd" }}>No parcels loaded yet. Try a search.</div>
//         ) : (
//           <div style={{ overflowX: "auto" }}>
//             <table style={{ width: "100%", borderCollapse: "collapse" }}>
//               <thead>
//                 <tr>
//                   <th style={styles.th}>Parcel #</th>
//                   <th style={styles.th}>Address</th>
//                   <th style={{ ...styles.th, textAlign: "right" }}>Land area (sq ft)</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {parcels.map((p) => (
//                   <tr
//                     key={p.id}
//                     onClick={() => {
//                       setSelectedId(p.id);
//                       setTab("overview");
//                     }}
//                     style={{
//                       cursor: "pointer",
//                       background: p.id === selectedId ? "#111" : "transparent"
//                     }}
//                   >
//                     <td style={styles.td}>{p.parcelNumber}</td>
//                     <td style={styles.td}>{p.siteAddress}</td>
//                     <td style={{ ...styles.td, textAlign: "right" }}>
//                       {Number(p.landAreaSqFt).toLocaleString()}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>

//             <div style={{ marginTop: 8, color: "#bdbdbd" }}>
//               Click a row to load parcel details, assessments, sales, and jurisdiction.
//             </div>
//           </div>
//         )}
//       </div>

//       {selectedId && (
//         <div style={{ marginTop: 14, ...styles.card }}>
//           <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
//             <div>
//               <div style={{ fontWeight: 900, marginBottom: 2 }}>Selected parcel</div>
//               <div style={{ color: "#bdbdbd" }}>Parcel ID: {selectedId}</div>
//             </div>
//             <div style={{ color: "#bdbdbd" }}>
//               {loadingDetail ? "Loading..." : detail ? "Loaded" : "Not loaded"}
//             </div>
//           </div>

//           <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
//             <button style={styles.tabBtn(tab === "overview")} onClick={() => setTab("overview")}>
//               Overview
//             </button>

//             <button style={styles.tabBtn(tab === "assessments")} onClick={loadAssessments}>
//               {loadingAssessments ? "Loading..." : "Assessments"}
//             </button>

//             <button style={styles.tabBtn(tab === "sales")} onClick={loadSales}>
//               {loadingSales ? "Loading..." : "Sales"}
//             </button>

//             <button
//               style={styles.tabBtn(tab === "jurisdiction")}
//               onClick={() => setTab("jurisdiction")}
//             >
//               Jurisdiction
//             </button>
//           </div>

//           {tab === "overview" && (
//             <div
//               style={{
//                 marginTop: 14,
//                 display: "grid",
//                 gridTemplateColumns: "1fr 1fr",
//                 gap: 12
//               }}
//             >
//               <div style={styles.card}>
//                 <div style={{ fontWeight: 900, marginBottom: 8 }}>Parcel</div>
//                 <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
//                   <div>Parcel #: {selected?.parcelNumber ?? detail?.parcelNumber ?? "—"}</div>
//                   <div>Address: {selected?.siteAddress ?? detail?.siteAddress ?? "—"}</div>
//                   <div>
//                     Land area:{" "}
//                     {selected
//                       ? Number(selected.landAreaSqFt).toLocaleString()
//                       : detail
//                       ? Number(detail.landAreaSqFt).toLocaleString()
//                       : "—"}{" "}
//                     sq ft
//                   </div>
//                   <div>
//                     Lat/Lon:{" "}
//                     {selected?.latitude != null && selected?.longitude != null
//                       ? `${selected.latitude} / ${selected.longitude}`
//                       : detail?.latitude != null && detail?.longitude != null
//                       ? `${detail.latitude} / ${detail.longitude}`
//                       : "—"}
//                   </div>
//                 </div>
//               </div>

//               <div style={styles.card}>
//                 <div style={{ fontWeight: 900, marginBottom: 8 }}>Latest Assessment</div>
//                 {latestAssessment ? (
//                   <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
//                     <div>Tax year: {latestAssessment.taxYear}</div>
//                     <div>Land: {money(Number(latestAssessment.landValue))}</div>
//                     <div>Building: {money(Number(latestAssessment.buildingValue))}</div>
//                     <div>Total: {money(Number(latestAssessment.assessedValue))}</div>
//                   </div>
//                 ) : (
//                   <div style={{ color: "#bdbdbd" }}>No latest assessment on this parcel.</div>
//                 )}
//               </div>
//             </div>
//           )}

//           {tab === "assessments" && (
//             <div style={{ marginTop: 14 }}>
//               {assessments.length === 0 ? (
//                 <div style={{ color: "#bdbdbd" }}>No assessments found for this parcel.</div>
//               ) : (
//                 <div style={{ overflowX: "auto" }}>
//                   <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `assessments_${selected?.parcelNumber ?? selectedId}.json`,
//                           JSON.stringify(assessments, null, 2),
//                           "application/json"
//                         )
//                       }
//                     >
//                       Download JSON
//                     </button>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `assessments_${selected?.parcelNumber ?? selectedId}.csv`,
//                           toCsv(assessments),
//                           "text/csv"
//                         )
//                       }
//                     >
//                       Download CSV
//                     </button>
//                   </div>

//                   <table style={{ width: "100%", borderCollapse: "collapse" }}>
//                     <thead>
//                       <tr>
//                         <th style={styles.th}>Tax year</th>
//                         <th style={styles.th}>Land</th>
//                         <th style={styles.th}>Building</th>
//                         <th style={styles.th}>Assessed</th>
//                         <th style={styles.th}>Created</th>
//                         <th style={styles.th}>Market est.</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {[...assessments]
//                         .sort(
//                           (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
//                         )
//                         .map((a) => (
//                           <tr key={a.id}>
//                             <td style={styles.td}>{a.taxYear}</td>
//                             <td style={styles.td}>{money(a.landValue)}</td>
//                             <td style={styles.td}>{money(a.buildingValue)}</td>
//                             <td style={styles.td}>{money(a.assessedValue)}</td>
//                             <td style={styles.td}>{new Date(a.createdAt).toLocaleString()}</td>
//                             <td style={styles.td}>
//                               {a.marketValueEstimate != null
//                                 ? money(Number(a.marketValueEstimate))
//                                 : "—"}
//                             </td>
//                           </tr>
//                         ))}
//                     </tbody>
//                   </table>
//                 </div>
//               )}
//             </div>
//           )}

//           {tab === "sales" && (
//             <div style={{ marginTop: 14 }}>
//               {sales.length === 0 ? (
//                 <div style={{ color: "#bdbdbd" }}>No sales found for this parcel.</div>
//               ) : (
//                 <div style={{ overflowX: "auto" }}>
//                   <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `sales_${selected?.parcelNumber ?? selectedId}.json`,
//                           JSON.stringify(sales, null, 2),
//                           "application/json"
//                         )
//                       }
//                     >
//                       Download JSON
//                     </button>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `sales_${selected?.parcelNumber ?? selectedId}.csv`,
//                           toCsv(sales),
//                           "text/csv"
//                         )
//                       }
//                     >
//                       Download CSV
//                     </button>
//                   </div>

//                   <table style={{ width: "100%", borderCollapse: "collapse" }}>
//                     <thead>
//                       <tr>
//                         <th style={styles.th}>Sale date</th>
//                         <th style={styles.th}>Sale price</th>
//                         <th style={styles.th}>Assessment/Sale</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {[...sales]
//                         .sort(
//                           (a, b) =>
//                             new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime()
//                         )
//                         .map((s) => (
//                           <tr key={s.id}>
//                             <td style={styles.td}>{new Date(s.saleDate).toLocaleDateString()}</td>
//                             <td style={styles.td}>{money(s.salePrice)}</td>
//                             <td style={styles.td}>{pct(s.assessmentToSaleRatio)}</td>
//                           </tr>
//                         ))}
//                     </tbody>
//                   </table>

//                   <div style={{ marginTop: 10, color: "#bdbdbd" }}>
//                     Ratio uses the latest assessment for the parcel divided by sale price.
//                   </div>
//                 </div>
//               )}
//             </div>
//           )}

//           {tab === "jurisdiction" && (
//             <div
//               style={{
//                 marginTop: 14,
//                 display: "grid",
//                 gridTemplateColumns: "1fr 1fr",
//                 gap: 12
//               }}
//             >
//               <div style={styles.card}>
//                 <div style={{ fontWeight: 900, marginBottom: 8 }}>Jurisdiction</div>

//                 <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
//                   <div>
//                     Jurisdiction name:{" "}
//                     {detail?.jurisdiction ?? selected?.jurisdictionName ?? "—"}
//                   </div>
//                   <div>Jurisdiction ID: {detail?.jurisdictionId ?? "—"}</div>
//                 </div>

//                 <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
//                   <button
//                     style={styles.btnGhost}
//                     onClick={() => {
//                       if (!jurisdictionPayload) return;
//                       downloadBlob(
//                         `jurisdiction_${selected?.parcelNumber ?? selectedId}.json`,
//                         JSON.stringify(jurisdictionPayload, null, 2),
//                         "application/json"
//                       );
//                     }}
//                     disabled={!jurisdictionPayload}
//                   >
//                     Download JSON
//                   </button>

//                   <button
//                     style={styles.btnGhost}
//                     onClick={() => {
//                       if (!jurisdictionPayload) return;
//                       downloadBlob(
//                         `jurisdiction_${selected?.parcelNumber ?? selectedId}.csv`,
//                         toCsv([jurisdictionPayload]),
//                         "text/csv"
//                       );
//                     }}
//                     disabled={!jurisdictionPayload}
//                   >
//                     Download CSV
//                   </button>
//                 </div>
//               </div>

//               <div style={styles.card}>
//                 <div style={{ fontWeight: 900, marginBottom: 8 }}>Parcel Context</div>
//                 <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
//                   <div>Parcel #: {selected?.parcelNumber ?? detail?.parcelNumber ?? "—"}</div>
//                   <div>Address: {selected?.siteAddress ?? detail?.siteAddress ?? "—"}</div>
//                   <div>
//                     Land area:{" "}
//                     {selected
//                       ? Number(selected.landAreaSqFt).toLocaleString()
//                       : detail
//                       ? Number(detail.landAreaSqFt).toLocaleString()
//                       : "—"}{" "}
//                     sq ft
//                   </div>
//                 </div>
//               </div>
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   );
// }


////////////////////////////////////////////////
// // frontend/src/pages/ParcelLookupPage.tsx
// import React, { useEffect, useMemo, useState } from "react";
// import {
//   getAssessmentsByParcel,
//   getParcel,
//   getSalesByParcel,
//   searchParcels,
//   type AssessmentDto,
//   type ParcelDetailDto,
//   type ParcelSummaryDto,
//   type SaleDto
// } from "../api/client";

// type TabKey = "overview" | "assessments" | "sales" | "jurisdiction";


// function money(n: number) {
//   try {
//     return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
//   } catch {
//     return `$${n.toLocaleString()}`;
//   }
// }

// function pct(n: number) {
//   return `${(n * 100).toFixed(2)}%`;
// }

// function downloadBlob(filename: string, content: string, mime: string) {
//   const blob = new Blob([content], { type: mime });
//   const url = URL.createObjectURL(blob);
//   const a = document.createElement("a");
//   a.href = url;
//   a.download = filename;
//   document.body.appendChild(a);
//   a.click();
//   a.remove();
//   URL.revokeObjectURL(url);
// }

// function toCsv(rows: any[]) {
//   if (!rows.length) return "";
//   const header = Object.keys(rows[0]);
//   const lines = [
//     header.join(","),
//     ...rows.map((r) =>
//       header
//         .map((k) => `"${String((r as any)[k] ?? "").replaceAll('"', '""')}"`)
//         .join(",")
//     )
//   ];
//   return lines.join("\n");
// }

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loadingSearch, setLoadingSearch] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
//   const [selectedId, setSelectedId] = useState<string>("");

//   const [detail, setDetail] = useState<ParcelDetailDto | null>(null);
//   const [tab, setTab] = useState<TabKey>("overview");

//   const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
//   const [loadingAssessments, setLoadingAssessments] = useState(false);

//   const [sales, setSales] = useState<SaleDto[]>([]);
//   const [loadingSales, setLoadingSales] = useState(false);

//   const styles = useMemo(() => {
//     const btn: React.CSSProperties = {
//       padding: "0.55rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#1c1c1c",
//       color: "#fff",
//       fontWeight: 900,
//       cursor: "pointer"
//     };

//     const btnGhost: React.CSSProperties = {
//       ...btn,
//       background: "#121212",
//       border: "1px solid #333",
//       fontWeight: 800
//     };

//     const input: React.CSSProperties = {
//       width: 520,
//       maxWidth: "75vw",
//       padding: "0.55rem 0.7rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#0b0b0b",
//       color: "#fff",
//       outline: "none"
//     };

//     const card: React.CSSProperties = {
//       border: "1px solid #222",
//       borderRadius: 14,
//       background: "#0b0b0b",
//       padding: 14
//     };

//     const tabBtn = (active: boolean): React.CSSProperties => ({
//       padding: "0.45rem 0.8rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: active ? "#ffffff" : "#151515",
//       color: active ? "#000" : "#fff",
//       fontWeight: 900,
//       cursor: "pointer"
//     });

//     const th: React.CSSProperties = {
//       textAlign: "left",
//       padding: "10px 10px",
//       color: "#d6d6d6",
//       borderBottom: "1px solid #222",
//       fontWeight: 900
//     };

//     const td: React.CSSProperties = {
//       padding: "10px 10px",
//       borderBottom: "1px solid #1a1a1a",
//       color: "#f1f1f1",
//       verticalAlign: "top"
//     };

//     return { btn, btnGhost, input, card, tabBtn, th, td };
//   }, []);

//   async function doSearch() {
//     setError(null);
//     const q = query.trim();
//     if (!q) return setError("Enter a parcel number, site address, or GUID.");

//     try {
//       setLoadingSearch(true);
//       const data = await searchParcels(q);
//       setParcels(data);
//       setSelectedId(data?.[0]?.id ?? "");
//       setDetail(null);
//       setAssessments([]);
//       setSales([]);
//       setTab("overview");
//     } catch (e: any) {
//       setError(e?.message ?? "Search failed.");
//     } finally {
//       setLoadingSearch(false);
//     }
//   }

//   // load parcel detail when selectedId changes
//   useEffect(() => {
//     let cancelled = false;

//     async function load() {
//       if (!selectedId) return;
//       setError(null);

//       try {
//         const d = await getParcel(selectedId);
//         if (!cancelled) setDetail(d);
//       } catch (e: any) {
//         if (!cancelled) setError(e?.message ?? "Failed to load parcel detail.");
//       }
//     }

//     load();
//     return () => {
//       cancelled = true;
//     };
//   }, [selectedId]);

//   async function loadAssessments() {
//     if (!selectedId) return;
//     setError(null);

//     try {
//       setLoadingAssessments(true);
//       const data = await getAssessmentsByParcel(selectedId);
//       setAssessments(data);
//       setTab("assessments");
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load assessments.");
//     } finally {
//       setLoadingAssessments(false);
//     }
//   }

//   async function loadSales() {
//     if (!selectedId) return;
//     setError(null);

//     try {
//       setLoadingSales(true);
//       const data = await getSalesByParcel(selectedId);
//       setSales(data);
//       setTab("sales");
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load sales.");
//     } finally {
//       setLoadingSales(false);
//     }
//   }

//   const selected = parcels.find((p) => p.id === selectedId) ?? null;

//   const latestAssessment = selected?.latestAssessment ?? null;

//   return (
//     <div>
//       <h2 style={{ margin: 0, fontSize: 28 }}>CAMA Parcel Viewer</h2>
//       <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//         Search by parcel number, site address, or GUID.
//       </div>

//       <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
//         <div style={{ fontWeight: 900, fontSize: 18 }}>Query:</div>
//         <input
//           style={styles.input}
//           value={query}
//           onChange={(e) => setQuery(e.target.value)}
//           placeholder="P-1001 or 123 Main St or a GUID"
//         />
//         <button style={styles.btn} onClick={doSearch} disabled={loadingSearch}>
//           {loadingSearch ? "Searching..." : "Search"}
//         </button>
//       </div>

//       {error && (
//         <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 800 }}>
//           Error: {error}
//         </div>
//       )}

//       <div style={{ marginTop: 16, ...styles.card }}>
//         <div style={{ fontWeight: 900, marginBottom: 8 }}>Results</div>
//         {parcels.length === 0 ? (
//           <div style={{ color: "#bdbdbd" }}>No parcels loaded yet. Try a search.</div>
//         ) : (
//           <div style={{ overflowX: "auto" }}>
//             <table style={{ width: "100%", borderCollapse: "collapse" }}>
//               <thead>
//                 <tr>
//                   <th style={styles.th}>Parcel #</th>
//                   <th style={styles.th}>Address</th>
//                   <th style={{ ...styles.th, textAlign: "right" }}>Land area (sq ft)</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {parcels.map((p) => (
//                   <tr
//                     key={p.id}
//                     onClick={() => setSelectedId(p.id)}
//                     style={{
//                       cursor: "pointer",
//                       background: p.id === selectedId ? "#111" : "transparent"
//                     }}
//                   >
//                     <td style={styles.td}>{p.parcelNumber}</td>
//                     <td style={styles.td}>{p.siteAddress}</td>
//                     <td style={{ ...styles.td, textAlign: "right" }}>
//                       {Number(p.landAreaSqFt).toLocaleString()}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//             <div style={{ marginTop: 8, color: "#bdbdbd" }}>
//               Click a row to load parcel details, assessments, and sales.
//             </div>
//           </div>
//         )}
//       </div>

//       {selectedId && (
//         <div style={{ marginTop: 14, ...styles.card }}>
//           <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
//             <div>
//               <div style={{ fontWeight: 900, marginBottom: 2 }}>Selected parcel</div>
//               <div style={{ color: "#bdbdbd" }}>Parcel ID: {selectedId}</div>
//             </div>
//             <div style={{ color: "#bdbdbd" }}>{detail ? "Loaded" : "Loading..."}</div>
//           </div>

//           <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
//             <button style={styles.tabBtn(tab === "overview")} onClick={() => setTab("overview")}>
//               Overview
//             </button>

//             <button style={styles.tabBtn(tab === "assessments")} onClick={loadAssessments}>
//               {loadingAssessments ? "Loading..." : "Assessments"}
//             </button>

//             <button style={styles.tabBtn(tab === "sales")} onClick={loadSales}>
//               {loadingSales ? "Loading..." : "Sales"}
//             </button>

//             <button
//               style={styles.tabBtn(tab === "jurisdiction")}
//               onClick={() => setTab("jurisdiction")}
//             >
//               Jurisdiction
//             </button>

//           </div>

//           {tab === "overview" && (
//             <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
//               <div style={styles.card}>
//                 <div style={{ fontWeight: 900, marginBottom: 8 }}>Parcel</div>
//                 <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
//                   <div>Parcel #: {selected?.parcelNumber ?? "—"}</div>
//                   <div>Address: {selected?.siteAddress ?? "—"}</div>
//                   <div>Land area: {selected ? Number(selected.landAreaSqFt).toLocaleString() : "—"} sq ft</div>
//                   <div>
//                     Lat/Lon:{" "}
//                     {selected?.latitude != null && selected?.longitude != null
//                       ? `${selected.latitude} / ${selected.longitude}`
//                       : "—"}
//                   </div>
//                 </div>
//               </div>

//               <div style={styles.card}>
//                 <div style={{ fontWeight: 900, marginBottom: 8 }}>Latest Assessment</div>
//                 {latestAssessment ? (
//                   <div style={{ color: "#eaeaea", lineHeight: 1.55 }}>
//                     <div>Tax year: {latestAssessment.taxYear}</div>
//                     <div>Land: {money(latestAssessment.landValue)}</div>
//                     <div>Building: {money(latestAssessment.buildingValue)}</div>
//                     <div>Total: {money(latestAssessment.assessedValue)}</div>
//                   </div>
//                 ) : (
//                   <div style={{ color: "#bdbdbd" }}>No latest assessment on this parcel.</div>
//                 )}
//               </div>
//             </div>
//           )}

//           {tab === "assessments" && (
//             <div style={{ marginTop: 14 }}>
//               {assessments.length === 0 ? (
//                 <div style={{ color: "#bdbdbd" }}>No assessments found for this parcel.</div>
//               ) : (
//                 <div style={{ overflowX: "auto" }}>
//                   <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `assessments_${selected?.parcelNumber ?? selectedId}.json`,
//                           JSON.stringify(assessments, null, 2),
//                           "application/json"
//                         )
//                       }
//                     >
//                       Download JSON
//                     </button>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `assessments_${selected?.parcelNumber ?? selectedId}.csv`,
//                           toCsv(assessments),
//                           "text/csv"
//                         )
//                       }
//                     >
//                       Download CSV
//                     </button>
//                   </div>

//                   <table style={{ width: "100%", borderCollapse: "collapse" }}>
//                     <thead>
//                       <tr>
//                         <th style={styles.th}>Tax year</th>
//                         <th style={styles.th}>Land</th>
//                         <th style={styles.th}>Building</th>
//                         <th style={styles.th}>Assessed</th>
//                         <th style={styles.th}>Created</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {assessments.map((a) => (
//                         <tr key={a.id}>
//                           <td style={styles.td}>{a.taxYear}</td>
//                           <td style={styles.td}>{money(a.landValue)}</td>
//                           <td style={styles.td}>{money(a.buildingValue)}</td>
//                           <td style={styles.td}>{money(a.assessedValue)}</td>
//                           <td style={styles.td}>{new Date(a.createdAt).toLocaleString()}</td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               )}
//             </div>
//           )}

//           {tab === "sales" && (
//             <div style={{ marginTop: 14 }}>
//               {sales.length === 0 ? (
//                 <div style={{ color: "#bdbdbd" }}>No sales found for this parcel.</div>
//               ) : (
//                 <div style={{ overflowX: "auto" }}>
//                   <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `sales_${selected?.parcelNumber ?? selectedId}.json`,
//                           JSON.stringify(sales, null, 2),
//                           "application/json"
//                         )
//                       }
//                     >
//                       Download JSON
//                     </button>
//                     <button
//                       style={styles.btnGhost}
//                       onClick={() =>
//                         downloadBlob(
//                           `sales_${selected?.parcelNumber ?? selectedId}.csv`,
//                           toCsv(sales),
//                           "text/csv"
//                         )
//                       }
//                     >
//                       Download CSV
//                     </button>
//                   </div>

//                   <table style={{ width: "100%", borderCollapse: "collapse" }}>
//                     <thead>
//                       <tr>
//                         <th style={styles.th}>Sale date</th>
//                         <th style={styles.th}>Sale price</th>
//                         <th style={styles.th}>Assessment/Sale</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {sales.map((s) => (
//                         <tr key={s.id}>
//                           <td style={styles.td}>{new Date(s.saleDate).toLocaleDateString()}</td>
//                           <td style={styles.td}>{money(s.salePrice)}</td>
//                           <td style={styles.td}>{pct(s.assessmentToSaleRatio)}</td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>

//                   <div style={{ marginTop: 10, color: "#bdbdbd" }}>
//                     Ratio uses the latest assessment for the parcel divided by sale price.
//                   </div>
//                 </div>
//               )}
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   );
// }

////////////////////////////////////////////////////
// import { useEffect, useMemo, useState } from "react";
// import {
//   getAssessmentsByParcel,
//   getParcel,
//   searchParcels,
//   type AssessmentDto,
//   type ParcelDetailDto,
//   type ParcelSummaryDto
// } from "../api/client";

// type TabKey = "overview" | "assessments";

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loadingSearch, setLoadingSearch] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const [results, setResults] = useState<ParcelSummaryDto[]>([]);

//   const [selectedId, setSelectedId] = useState<string | null>(null);
//   const [selectedDetail, setSelectedDetail] = useState<ParcelDetailDto | null>(null);
//   const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
//   const [loadingDetail, setLoadingDetail] = useState(false);
//   const [tab, setTab] = useState<TabKey>("overview");

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError(null);

//     const trimmed = query.trim();
//     if (!trimmed) {
//       setError("Please enter a parcel number, address, or ID.");
//       return;
//     }

//     try {
//       setLoadingSearch(true);
//       const data = await searchParcels(trimmed);

//       setResults(data ?? []);
//       setSelectedId(null);
//       setSelectedDetail(null);
//       setAssessments([]);
//       setTab("overview");

//       if (!data || data.length === 0) setError("No parcels found for that query.");
//     } catch (err: any) {
//       setError(err?.message ?? "Unexpected error contacting the API.");
//     } finally {
//       setLoadingSearch(false);
//     }
//   };

//   useEffect(() => {
//     if (!selectedId) return;

//     let cancelled = false;
//     setLoadingDetail(true);
//     setError(null);

//     (async () => {
//       try {
//         const [parcel, a] = await Promise.all([
//           getParcel(selectedId),
//           getAssessmentsByParcel(selectedId)
//         ]);

//         if (cancelled) return;

//         setSelectedDetail(parcel);
//         setAssessments(a ?? []);
//       } catch (e: any) {
//         if (cancelled) return;
//         setSelectedDetail(null);
//         setAssessments([]);
//         setError(e?.message ?? "Failed to load parcel details.");
//       } finally {
//         if (!cancelled) setLoadingDetail(false);
//       }
//     })();

//     return () => {
//       cancelled = true;
//     };
//   }, [selectedId]);

//   const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

//   const latestAssessment = useMemo(() => {
//     if (!assessments.length) return null;
//     const copy = [...assessments];
//     copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
//     return copy[0];
//   }, [assessments]);

//   const styles = useMemo(() => {
//     const card: React.CSSProperties = {
//       border: "1px solid #222",
//       borderRadius: 12,
//       background: "#0f0f0f",
//       padding: 16
//     };

//     const th: React.CSSProperties = {
//       textAlign: "left",
//       fontWeight: 800,
//       color: "#ddd",
//       borderBottom: "1px solid #222",
//       padding: "10px 10px",
//       whiteSpace: "nowrap"
//     };

//     const td: React.CSSProperties = {
//       color: "#eee",
//       borderBottom: "1px solid #1e1e1e",
//       padding: "10px 10px",
//       verticalAlign: "top"
//     };

//     const tabBtn = (active: boolean): React.CSSProperties => ({
//       padding: "0.5rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: active ? "#ffffff" : "#151515",
//       color: active ? "#000" : "#fff",
//       cursor: "pointer",
//       fontWeight: 800
//     });

//     return { card, th, td, tabBtn };
//   }, []);

//   return (
//     <div style={{ marginTop: 2 }}>
//       <h2 style={{ margin: 0, fontSize: 26 }}>CAMA Parcel Viewer</h2>
//       <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//         Search by parcel number, site address, or GUID.
//       </div>

//       <form
//         onSubmit={handleSubmit}
//         style={{
//           marginTop: 14,
//           display: "flex",
//           gap: 10,
//           alignItems: "center",
//           flexWrap: "wrap"
//         }}
//       >
//         <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
//           <span style={{ color: "#e7e7e7", fontWeight: 800 }}>Query:</span>
//           <input
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             placeholder="P-1001 or 123 Main St or a GUID"
//             style={{
//               width: 520,
//               maxWidth: "75vw",
//               padding: "0.55rem 0.7rem",
//               borderRadius: 10,
//               border: "1px solid #2a2a2a",
//               background: "#0b0b0b",
//               color: "#fff",
//               outline: "none"
//             }}
//           />
//         </label>

//         <button
//           type="submit"
//           disabled={loadingSearch}
//           style={{
//             padding: "0.58rem 1rem",
//             borderRadius: 10,
//             border: "1px solid #2a2a2a",
//             background: loadingSearch ? "#2a2a2a" : "#1c1c1c",
//             color: "#fff",
//             cursor: loadingSearch ? "default" : "pointer",
//             fontWeight: 900
//           }}
//         >
//           {loadingSearch ? "Searching..." : "Search"}
//         </button>
//       </form>

//       {error && (
//         <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 800 }}>
//           Error: {error}
//         </div>
//       )}

//       {/* Results */}
//       {results.length > 0 && (
//         <div style={{ ...styles.card, marginTop: 14, padding: 0, overflow: "hidden" }}>
//           <div style={{ padding: 16, borderBottom: "1px solid #222" }}>
//             <div style={{ fontWeight: 900, fontSize: 18 }}>Results</div>
//             <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//               Click a row to load parcel details and assessments.
//             </div>
//           </div>

//           <table style={{ width: "100%", borderCollapse: "collapse" }}>
//             <thead>
//               <tr style={{ background: "#0c0c0c" }}>
//                 <th style={styles.th}>Parcel #</th>
//                 <th style={styles.th}>Address</th>
//                 <th style={{ ...styles.th, textAlign: "right" }}>Land area (sq ft)</th>
//               </tr>
//             </thead>

//             <tbody>
//               {results.map((p) => {
//                 const isSelected = selectedId === p.id;

//                 return (
//                   <tr
//                     key={p.id}
//                     onClick={() => {
//                       setSelectedId(p.id);
//                       setTab("overview");
//                     }}
//                     style={{
//                       background: isSelected ? "#141414" : "#101010",
//                       cursor: "pointer"
//                     }}
//                   >
//                     <td style={styles.td}>{p.parcelNumber}</td>
//                     <td style={styles.td}>{p.siteAddress}</td>
//                     <td style={{ ...styles.td, textAlign: "right" }}>
//                       {Number(p.landAreaSqFt).toLocaleString()}
//                     </td>
//                   </tr>
//                 );
//               })}
//             </tbody>
//           </table>
//         </div>
//       )}

//       {!loadingSearch && results.length === 0 && !error && (
//         <div style={{ marginTop: 14, color: "#9b9b9b" }}>No parcels loaded yet. Try a search.</div>
//       )}

//       {/* Detail */}
//       {selectedId && (
//         <div style={{ ...styles.card, marginTop: 14 }}>
//           <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
//             <div>
//               <div style={{ fontSize: 20, fontWeight: 900 }}>Selected parcel</div>
//               <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//                 Parcel ID: <code style={{ color: "#fff" }}>{selectedId}</code>
//               </div>
//             </div>
//             <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//               {loadingDetail ? "Loading…" : selectedDetail ? "Loaded" : "Not loaded"}
//             </div>
//           </div>

//           <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
//             {(["overview", "assessments"] as TabKey[]).map((k) => (
//               <button key={k} type="button" onClick={() => setTab(k)} style={styles.tabBtn(tab === k)}>
//                 {k[0].toUpperCase() + k.slice(1)}
//               </button>
//             ))}
//           </div>

//           <div style={{ marginTop: 14 }}>
//             {!loadingDetail && selectedDetail && tab === "overview" && (
//               <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
//                 <div style={{ ...styles.card, background: "#0b0b0b" }}>
//                   <div style={{ fontWeight: 900, fontSize: 16 }}>Parcel</div>
//                   <div style={{ marginTop: 10 }}>
//                     Parcel #: <strong>{selectedDetail.parcelNumber}</strong>
//                   </div>
//                   <div style={{ marginTop: 6 }}>
//                     Address: <strong>{selectedDetail.siteAddress}</strong>
//                   </div>
//                   <div style={{ marginTop: 6 }}>
//                     Land area: <strong>{Number(selectedDetail.landAreaSqFt).toLocaleString()}</strong> sq ft
//                   </div>
//                   <div style={{ marginTop: 6 }}>
//                     Lat/Lon: <strong>{selectedDetail.latitude ?? "—"} / {selectedDetail.longitude ?? "—"}</strong>
//                   </div>
//                 </div>

//                 <div style={{ ...styles.card, background: "#0b0b0b" }}>
//                   <div style={{ fontWeight: 900, fontSize: 16 }}>Latest Assessment</div>
//                   {latestAssessment ? (
//                     <div style={{ marginTop: 10 }}>
//                       <div>Tax year: <strong>{latestAssessment.taxYear}</strong></div>
//                       <div>Land: <strong>{money(latestAssessment.landValue)}</strong></div>
//                       <div>Building: <strong>{money(latestAssessment.buildingValue)}</strong></div>
//                       <div>Total: <strong>{money(latestAssessment.assessedValue)}</strong></div>
//                     </div>
//                   ) : (
//                     <div style={{ marginTop: 10, color: "#bdbdbd" }}>
//                       No assessments found for this parcel.
//                     </div>
//                   )}
//                 </div>
//               </div>
//             )}

//             {!loadingDetail && selectedDetail && tab === "assessments" && (
//               <div style={{ ...styles.card, background: "#0b0b0b" }}>
//                 <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 10 }}>
//                   Assessments ({assessments.length})
//                 </div>

//                 {assessments.length === 0 ? (
//                   <div style={{ color: "#bdbdbd" }}>No assessments recorded.</div>
//                 ) : (
//                   <table style={{ width: "100%", borderCollapse: "collapse" }}>
//                     <thead>
//                       <tr>
//                         <th style={styles.th}>Created</th>
//                         <th style={styles.th}>Tax year</th>
//                         <th style={{ ...styles.th, textAlign: "right" }}>Land</th>
//                         <th style={{ ...styles.th, textAlign: "right" }}>Building</th>
//                         <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {[...assessments]
//                         .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
//                         .map((a) => (
//                           <tr key={a.id}>
//                             <td style={styles.td}>{new Date(a.createdAt).toLocaleString()}</td>
//                             <td style={styles.td}>{a.taxYear}</td>
//                             <td style={{ ...styles.td, textAlign: "right" }}>{money(a.landValue)}</td>
//                             <td style={{ ...styles.td, textAlign: "right" }}>{money(a.buildingValue)}</td>
//                             <td style={{ ...styles.td, textAlign: "right" }}>{money(a.assessedValue)}</td>
//                           </tr>
//                         ))}
//                     </tbody>
//                   </table>
//                 )}
//               </div>
//             )}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }




///////////////////////////////////////////////////////////////
// // frontend/src/pages/ParcelLookupPage.tsx
// import { useEffect, useMemo, useState } from "react";
// import {
//   getAssessmentsByParcel,
//   getParcel,
//   searchParcels,
//   type Assessment,
//   type Parcel,
// } from "../api/client";

// type TabKey = "overview" | "assessments";

// export function ParcelLookupPage() {
//   const [query, setQuery] = useState("");
//   const [loadingSearch, setLoadingSearch] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const [results, setResults] = useState<Parcel[]>([]);

//   const [selectedId, setSelectedId] = useState<string | null>(null);
//   const [selectedDetail, setSelectedDetail] = useState<Parcel | null>(null);
//   const [assessments, setAssessments] = useState<Assessment[]>([]);
//   const [loadingDetail, setLoadingDetail] = useState(false);
//   const [tab, setTab] = useState<TabKey>("overview");

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError(null);

//     const trimmed = query.trim();
//     if (!trimmed) {
//       setError("Please enter a parcel number, address, or ID.");
//       return;
//     }

//     try {
//       setLoadingSearch(true);
//       const data = await searchParcels(trimmed);

//       setResults(data ?? []);
//       setSelectedId(null);
//       setSelectedDetail(null);
//       setAssessments([]);
//       setTab("overview");

//       if (!data || data.length === 0) setError("No parcels found for that query.");
//     } catch (err: any) {
//       setError(err?.message ?? "Unexpected error contacting the API.");
//     } finally {
//       setLoadingSearch(false);
//     }
//   };

//   // Load parcel + assessments when selected
//   useEffect(() => {
//     if (!selectedId) return;

//     let cancelled = false;
//     setLoadingDetail(true);
//     setError(null);

//     (async () => {
//       try {
//         const [parcel, a] = await Promise.all([
//           getParcel(selectedId),
//           getAssessmentsByParcel(selectedId),
//         ]);

//         if (cancelled) return;

//         setSelectedDetail(parcel);
//         setAssessments(a ?? []);
//       } catch (e: any) {
//         if (cancelled) return;
//         setSelectedDetail(null);
//         setAssessments([]);
//         setError(e?.message ?? "Failed to load parcel details.");
//       } finally {
//         if (!cancelled) setLoadingDetail(false);
//       }
//     })();

//     return () => {
//       cancelled = true;
//     };
//   }, [selectedId]);

//   const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

//   const latestAssessment = useMemo(() => {
//     if (!assessments.length) return null;
//     const copy = [...assessments];
//     copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
//     return copy[0];
//   }, [assessments]);

//   const styles = useMemo(() => {
//     const card: React.CSSProperties = {
//       border: "1px solid #222",
//       borderRadius: 12,
//       background: "#0f0f0f",
//       padding: 16,
//     };

//     const th: React.CSSProperties = {
//       textAlign: "left",
//       fontWeight: 700,
//       color: "#ddd",
//       borderBottom: "1px solid #222",
//       padding: "10px 10px",
//       whiteSpace: "nowrap",
//     };

//     const td: React.CSSProperties = {
//       color: "#eee",
//       borderBottom: "1px solid #1e1e1e",
//       padding: "10px 10px",
//       verticalAlign: "top",
//     };

//     const tabBtn = (active: boolean): React.CSSProperties => ({
//       padding: "0.5rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: active ? "#ffffff" : "#151515",
//       color: active ? "#000" : "#fff",
//       cursor: "pointer",
//       fontWeight: 700,
//       letterSpacing: 0.2,
//     });

//     return { card, th, td, tabBtn };
//   }, []);

//   return (
//     <div style={{ marginTop: 10 }}>
//       {/* Search */}
//       <div style={{ ...styles.card, padding: 18 }}>
//         <h2 style={{ margin: 0, fontSize: 26 }}>CAMA Parcel Viewer</h2>
//         <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//           Search by parcel number, site address, or GUID.
//         </div>

//         <form
//           onSubmit={handleSubmit}
//           style={{
//             marginTop: 14,
//             display: "flex",
//             gap: 10,
//             alignItems: "center",
//             flexWrap: "wrap",
//           }}
//         >
//           <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
//             <span style={{ color: "#e7e7e7", fontWeight: 700 }}>Query:</span>
//             <input
//               value={query}
//               onChange={(e) => setQuery(e.target.value)}
//               placeholder="123-456-789 or 123 Main St or a GUID"
//               style={{
//                 width: 520,
//                 maxWidth: "75vw",
//                 padding: "0.55rem 0.7rem",
//                 borderRadius: 10,
//                 border: "1px solid #2a2a2a",
//                 background: "#0b0b0b",
//                 color: "#fff",
//                 outline: "none",
//               }}
//             />
//           </label>

//           <button
//             type="submit"
//             disabled={loadingSearch}
//             style={{
//               padding: "0.58rem 1rem",
//               borderRadius: 10,
//               border: "1px solid #2a2a2a",
//               background: loadingSearch ? "#2a2a2a" : "#1c1c1c",
//               color: "#fff",
//               cursor: loadingSearch ? "default" : "pointer",
//               fontWeight: 800,
//             }}
//           >
//             {loadingSearch ? "Searching..." : "Search"}
//           </button>
//         </form>

//         {error && (
//           <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 700 }}>
//             Error: {error}
//           </div>
//         )}
//       </div>

//       {/* Results */}
//       {results.length > 0 && (
//         <div style={{ ...styles.card, marginTop: 14, padding: 0, overflow: "hidden" }}>
//           <div style={{ padding: 16, borderBottom: "1px solid #222" }}>
//             <div style={{ fontWeight: 900, fontSize: 18 }}>Results</div>
//             <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//               Click a row to load parcel details and assessments.
//             </div>
//           </div>

//           <table style={{ width: "100%", borderCollapse: "collapse" }}>
//             <thead>
//               <tr style={{ background: "#0c0c0c" }}>
//                 <th style={styles.th}>Parcel #</th>
//                 <th style={styles.th}>Address</th>
//                 <th style={{ ...styles.th, textAlign: "right" }}>Land area (sq ft)</th>
//               </tr>
//             </thead>

//             <tbody>
//               {results.map((p) => {
//                 const isSelected = selectedId === p.id;

//                 return (
//                   <tr
//                     key={p.id}
//                     onClick={() => {
//                       setSelectedId(p.id);
//                       setTab("overview");
//                     }}
//                     style={{
//                       background: isSelected ? "#141414" : "#101010",
//                       cursor: "pointer",
//                     }}
//                   >
//                     <td style={styles.td}>{p.parcelNumber}</td>
//                     <td style={styles.td}>{p.siteAddress}</td>
//                     <td style={{ ...styles.td, textAlign: "right" }}>
//                       {Number(p.landAreaSqFt).toLocaleString()}
//                     </td>
//                   </tr>
//                 );
//               })}
//             </tbody>
//           </table>
//         </div>
//       )}

//       {!loadingSearch && results.length === 0 && !error && (
//         <div style={{ marginTop: 14, color: "#9b9b9b" }}>No parcels loaded yet. Try a search.</div>
//       )}

//       {/* Detail */}
//       {selectedId && (
//         <div style={{ ...styles.card, marginTop: 14 }}>
//           <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
//             <div>
//               <div style={{ fontSize: 20, fontWeight: 900 }}>Selected parcel</div>
//               <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//                 Parcel ID: <code style={{ color: "#fff" }}>{selectedId}</code>
//               </div>
//             </div>

//             <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//               {loadingDetail ? "Loading…" : selectedDetail ? "Loaded" : "Not loaded"}
//             </div>
//           </div>

//           <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
//             {(["overview", "assessments"] as TabKey[]).map((k) => (
//               <button key={k} type="button" onClick={() => setTab(k)} style={styles.tabBtn(tab === k)}>
//                 {k[0].toUpperCase() + k.slice(1)}
//               </button>
//             ))}
//           </div>

//           <div style={{ marginTop: 14 }}>
//             {!loadingDetail && !selectedDetail && (
//               <div style={{ color: "#ff7b7b", fontWeight: 700 }}>
//                 Could not load parcel details from <code>GET /api/Parcels/{`{id}`}</code>.
//                 <div style={{ marginTop: 8 }}>
//                   Check <code>docker logs -n 200 cama_api</code> for the exception.
//                 </div>
//               </div>
//             )}

//             {!loadingDetail && selectedDetail && (
//               <>
//                 {tab === "overview" && (
//                   <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
//                     <div style={{ ...styles.card, background: "#0b0b0b" }}>
//                       <div style={{ fontWeight: 900, fontSize: 16 }}>Parcel</div>
//                       <div style={{ marginTop: 10 }}>
//                         Parcel #: <strong>{selectedDetail.parcelNumber}</strong>
//                       </div>
//                       <div style={{ marginTop: 6 }}>
//                         Address: <strong>{selectedDetail.siteAddress}</strong>
//                       </div>
//                       <div style={{ marginTop: 6 }}>
//                         Land area:{" "}
//                         <strong>{Number(selectedDetail.landAreaSqFt).toLocaleString()}</strong> sq ft
//                       </div>
//                       <div style={{ marginTop: 6 }}>
//                         Lat/Lon:{" "}
//                         <strong>
//                           {selectedDetail.latitude ?? "—"} / {selectedDetail.longitude ?? "—"}
//                         </strong>
//                       </div>
//                     </div>

//                     <div style={{ ...styles.card, background: "#0b0b0b" }}>
//                       <div style={{ fontWeight: 900, fontSize: 16 }}>Latest Assessment</div>
//                       {latestAssessment ? (
//                         <div style={{ marginTop: 10 }}>
//                           <div>
//                             Tax year: <strong>{latestAssessment.taxYear}</strong>
//                           </div>
//                           <div>
//                             Land: <strong>{money(latestAssessment.landValue)}</strong>
//                           </div>
//                           <div>
//                             Building: <strong>{money(latestAssessment.buildingValue)}</strong>
//                           </div>
//                           <div>
//                             Total: <strong>{money(latestAssessment.totalAssessedValue)}</strong>
//                           </div>
//                         </div>
//                       ) : (
//                         <div style={{ marginTop: 10, color: "#bdbdbd" }}>
//                           No assessments found for this parcel.
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 )}

//                 {tab === "assessments" && (
//                   <div style={{ ...styles.card, background: "#0b0b0b" }}>
//                     <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 10 }}>
//                       Assessments ({assessments.length})
//                     </div>

//                     {assessments.length === 0 ? (
//                       <div style={{ color: "#bdbdbd" }}>No assessments recorded.</div>
//                     ) : (
//                       <table style={{ width: "100%", borderCollapse: "collapse" }}>
//                         <thead>
//                           <tr>
//                             <th style={styles.th}>Created</th>
//                             <th style={styles.th}>Tax year</th>
//                             <th style={{ ...styles.th, textAlign: "right" }}>Land</th>
//                             <th style={{ ...styles.th, textAlign: "right" }}>Building</th>
//                             <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
//                           </tr>
//                         </thead>

//                         <tbody>
//   {[...assessments]
//     .sort(
//       (a, b) =>
//         new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
//     )
//     .map((a) => (
//       <tr key={a.id}>
//         <td style={styles.td}>{new Date(a.createdAt).toLocaleString()}</td>
//         <td style={styles.td}>{a.taxYear}</td>
//         <td style={{ ...styles.td, textAlign: "right" }}>
//           {money(a.landValue)}
//         </td>
//         <td style={{ ...styles.td, textAlign: "right" }}>
//           {money(a.buildingValue)}
//         </td>
//         <td style={{ ...styles.td, textAlign: "right" }}>
//           {money(a.assessedValue)}
//         </td>
//       </tr>
//     ))}
// </tbody>

//                       </table>
//                     )}
//                   </div>
//                 )}
//               </>
//             )}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
