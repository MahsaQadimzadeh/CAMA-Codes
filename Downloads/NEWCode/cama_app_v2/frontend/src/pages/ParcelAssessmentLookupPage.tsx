
import React, { useMemo, useState } from "react";
import {
  getAssessmentsByParcel,
  searchParcels,
  type ParcelSummaryDto,
  type AssessmentDto,
} from "../api/client";

import * as XLSX from "xlsx";

type ViewMode = "all" | "latest";
type SortKey = "taxYear" | "createdAt" | "assessedValue";
type SortDir = "desc" | "asc";
type ExportFormat = "csv" | "json" | "xlsx";

function money(n: number) {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(n);
}

function dt(iso: string | Date) {
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "2-digit" });
}

function safeNum(x: any): number {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

function downloadBlob(filename: string, blob: Blob) {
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

  const headers = Object.keys(rows[0]);
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    const needs = /[",\n]/.test(s);
    const out = s.replace(/"/g, '""');
    return needs ? `"${out}"` : out;
  };

  const lines = [
    headers.map(esc).join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ];

  return lines.join("\n");
}

/**
 * IMPORTANT:
 * default export so `import ParcelAssessmentLookupPage from ...` works
 */
export default function ParcelAssessmentLookupPage() {
  const [query, setQuery] = useState("");
  const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
  const [selectedId, setSelectedId] = useState("");

  const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingAssessments, setLoadingAssessments] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [sortKey, setSortKey] = useState<SortKey>("taxYear");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const [exportFormat, setExportFormat] = useState<ExportFormat>("xlsx");

  const styles = useMemo(() => {
    const card: React.CSSProperties = {
      background: "#0b0b0b",
      border: "1px solid #222",
      borderRadius: 16,
      padding: 14,
    };

    const row: React.CSSProperties = {
      display: "flex",
      gap: 10,
      flexWrap: "wrap",
      alignItems: "center",
    };

    const input: React.CSSProperties = {
      width: 520,
      maxWidth: "75vw",
      padding: "0.55rem 0.7rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: "#0b0b0b",
      color: "#fff",
      outline: "none",
    };

    const select: React.CSSProperties = {
      width: 520,
      maxWidth: "75vw",
      padding: "0.55rem 0.7rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: "#0b0b0b",
      color: "#fff",
      outline: "none",
    };

    const btn: React.CSSProperties = {
      padding: "0.55rem 0.85rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: "#1c1c1c",
      color: "#fff",
      fontWeight: 900,
      cursor: "pointer",
      userSelect: "none",
    };

    const btnDisabled: React.CSSProperties = { ...btn, opacity: 0.6, cursor: "not-allowed" };

    const pill: React.CSSProperties = {
      padding: "6px 10px",
      borderRadius: 999,
      border: "1px solid #2a2a2a",
      background: "#121212",
      color: "#eaeaea",
      fontWeight: 900,
      fontSize: 12,
      cursor: "pointer",
      userSelect: "none",
    };

    const pillActive: React.CSSProperties = {
      ...pill,
      background: "#ffffff",
      color: "#0b0b0b",
      border: "1px solid #ffffff",
    };

    const miniSelect: React.CSSProperties = {
      padding: "0.55rem 0.7rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: "#0b0b0b",
      color: "#fff",
      outline: "none",
    };

    return { card, row, input, select, btn, btnDisabled, pill, pillActive, miniSelect };
  }, []);

  async function doSearch() {
    setError(null);
    setAssessments([]);
    const q = query.trim();
    if (!q) {
      setError("Enter an address or parcel number to search.");
      return;
    }

    try {
      setLoadingSearch(true);
      const data = await searchParcels(q);
      setParcels(data ?? []);
      setSelectedId(data?.[0]?.id ?? "");
    } catch (e: any) {
      setError(e?.message ?? "Search failed.");
    } finally {
      setLoadingSearch(false);
    }
  }

  async function loadAssessments() {
    setError(null);
    setAssessments([]);
    if (!selectedId) {
      setError("Select a parcel first.");
      return;
    }

    try {
      setLoadingAssessments(true);
      const data = await getAssessmentsByParcel(selectedId);
      setAssessments(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load assessments.");
    } finally {
      setLoadingAssessments(false);
    }
  }

  const computed = useMemo(() => {
    const items = [...assessments];

    const latest =
      items
        .slice()
        .sort((a, b) => {
          const ty = safeNum(b.taxYear) - safeNum(a.taxYear);
          if (ty !== 0) return ty;
          return new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime();
        })[0] ?? null;

    const filtered = viewMode === "latest" ? (latest ? [latest] : []) : items;

    const dir = sortDir === "desc" ? -1 : 1;
    const sorted = filtered.sort((a, b) => {
      if (sortKey === "taxYear") return dir * (safeNum(a.taxYear) - safeNum(b.taxYear));
      if (sortKey === "assessedValue") return dir * (safeNum(a.assessedValue) - safeNum(b.assessedValue));
      return dir * (new Date(String(a.createdAt)).getTime() - new Date(String(b.createdAt)).getTime());
    });

    const totalAssessed = items.reduce((s, x) => s + safeNum(x.assessedValue), 0);
    const totalLand = items.reduce((s, x) => s + safeNum(x.landValue), 0);
    const totalBldg = items.reduce((s, x) => s + safeNum(x.buildingValue), 0);

    const years = Array.from(new Set(items.map((x) => safeNum(x.taxYear))))
      .filter(Boolean)
      .sort((a, b) => b - a);

    return { latest, sorted, totalAssessed, totalLand, totalBldg, years };
  }, [assessments, viewMode, sortKey, sortDir]);

  function exportCurrent() {
    if (!computed.sorted.length) {
      setError("No assessment records to export.");
      return;
    }

    // Export a clean, user-friendly schema
    const rows = computed.sorted.map((a) => ({
      id: a.id,
      taxYear: a.taxYear,
      landValue: safeNum(a.landValue),
      buildingValue: safeNum(a.buildingValue),
      assessedValue: safeNum(a.assessedValue),
      marketValueEstimate: a.marketValueEstimate == null ? null : safeNum(a.marketValueEstimate),
      createdAt: a.createdAt,
      notes: (a as any).notes ?? null,
    }));

    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const base = `assessments-${viewMode}-${ts}`;

    if (exportFormat === "json") {
      const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
      downloadBlob(`${base}.json`, blob);
      return;
    }

    if (exportFormat === "csv") {
      const csv = toCsv(rows);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      downloadBlob(`${base}.csv`, blob);
      return;
    }

    // xlsx
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assessments");
    XLSX.writeFile(wb, `${base}.xlsx`);
  }

  return (
    <div>
      <h2 style={{ margin: 0, fontSize: 26 }}>Parcel Assessment Lookup</h2>
      <div style={{ color: "#bdbdbd", marginTop: 6 }}>
        Search parcels, then load and review assessments.
      </div>

      {/* Search */}
      <div style={{ ...styles.row, marginTop: 14 }}>
        <input
          style={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="123 Main St"
          onKeyDown={(e) => {
            if (e.key === "Enter") doSearch();
          }}
        />
        <button
          style={loadingSearch ? styles.btnDisabled : styles.btn}
          disabled={loadingSearch}
          onClick={doSearch}
        >
          {loadingSearch ? "Searching..." : "Search Parcels"}
        </button>
      </div>

      {/* Parcel dropdown */}
      {parcels.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ color: "#bdbdbd", marginBottom: 8 }}>Select a parcel</div>
          <select
            style={styles.select}
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {parcels.map((p) => (
              <option key={p.id} value={p.id}>
                {p.parcelNumber} | {p.siteAddress} | {Number(p.landAreaSqFt).toLocaleString()} sq ft
              </option>
            ))}
          </select>

          <div style={{ ...styles.row, marginTop: 10 }}>
            <button
              style={loadingAssessments ? styles.btnDisabled : styles.btn}
              disabled={loadingAssessments}
              onClick={loadAssessments}
            >
              {loadingAssessments ? "Loading..." : "Load Assessments"}
            </button>

            {/* Download controls */}
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
              style={styles.miniSelect}
              title="Choose export format"
            >
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
              <option value="json">JSON (.json)</option>
            </select>

            <button
              style={!computed.sorted.length ? styles.btnDisabled : styles.btn}
              disabled={!computed.sorted.length}
              onClick={exportCurrent}
              title="Download the currently displayed assessment rows"
            >
              Download
            </button>

            <span style={{ color: "#bdbdbd", fontWeight: 800 }}>
              {assessments.length > 0 ? `${assessments.length} record(s)` : ""}
            </span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 900 }}>
          Error: {error}
        </div>
      )}

      {/* Controls + Summary Bar */}
      {assessments.length > 0 && (
        <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
          <div style={styles.card}>
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ color: "#bdbdbd", fontWeight: 900 }}>View</span>
                <span
                  style={viewMode === "all" ? styles.pillActive : styles.pill}
                  onClick={() => setViewMode("all")}
                >
                  All
                </span>
                <span
                  style={viewMode === "latest" ? styles.pillActive : styles.pill}
                  onClick={() => setViewMode("latest")}
                >
                  Latest
                </span>

                <span style={{ color: "#bdbdbd", fontWeight: 900, marginLeft: 6 }}>Sort</span>
                {(["taxYear", "createdAt", "assessedValue"] as SortKey[]).map((k) => (
                  <span
                    key={k}
                    style={sortKey === k ? styles.pillActive : styles.pill}
                    onClick={() => setSortKey(k)}
                    title="Click to sort by this column"
                  >
                    {k === "taxYear" ? "Tax Year" : k === "createdAt" ? "Created" : "Assessed"}
                  </span>
                ))}

                <span
                  style={styles.pill}
                  onClick={() => setSortDir((d) => (d === "desc" ? "asc" : "desc"))}
                  title="Toggle sort direction"
                >
                  {sortDir === "desc" ? "Desc" : "Asc"}
                </span>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
                <span style={styles.pill}>Years: {computed.years.length ? computed.years.join(", ") : "—"}</span>
              </div>
            </div>

            <div
              style={{
                marginTop: 12,
                display: "grid",
                gap: 12,
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              }}
            >
              <div style={{ background: "#0f0f0f", border: "1px solid #222", borderRadius: 14, padding: 12 }}>
                <div style={{ color: "#bdbdbd", fontWeight: 900, fontSize: 12 }}>Latest</div>
                <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>
                  {computed.latest ? computed.latest.taxYear : "—"}
                </div>
                <div style={{ color: "#bdbdbd", marginTop: 6 }}>
                  Assessed:{" "}
                  <span style={{ color: "#fff", fontWeight: 900 }}>
                    {computed.latest ? money(safeNum(computed.latest.assessedValue)) : "—"}
                  </span>
                </div>
              </div>

              <div style={{ background: "#0f0f0f", border: "1px solid #222", borderRadius: 14, padding: 12 }}>
                <div style={{ color: "#bdbdbd", fontWeight: 900, fontSize: 12 }}>Totals (all records)</div>
                <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{money(computed.totalAssessed)}</div>
                <div style={{ color: "#bdbdbd", marginTop: 6 }}>
                  Land: <span style={{ color: "#fff", fontWeight: 900 }}>{money(computed.totalLand)}</span>
                  {"  "}·{"  "}
                  Building: <span style={{ color: "#fff", fontWeight: 900 }}>{money(computed.totalBldg)}</span>
                </div>
              </div>

              <div style={{ background: "#0f0f0f", border: "1px solid #222", borderRadius: 14, padding: 12 }}>
                <div style={{ color: "#bdbdbd", fontWeight: 900, fontSize: 12 }}>Showing</div>
                <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{computed.sorted.length} record(s)</div>
                <div style={{ color: "#bdbdbd", marginTop: 6 }}>
                  Mode: <span style={{ color: "#fff", fontWeight: 900 }}>{viewMode}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Assessments table */}
          <div style={{ ...styles.card, padding: 0, overflow: "hidden" }}>
            <div style={{ padding: 14, borderBottom: "1px solid #222" }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>Assessments</div>
              <div style={{ color: "#bdbdbd", marginTop: 4 }}>
                Tip: switch to “Latest” view to see only the most recent record.
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
                <thead>
                  <tr style={{ background: "#0f0f0f" }}>
                    {["Tax Year", "Land", "Building", "Assessed", "Market Estimate", "Created"].map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: "left",
                          padding: "12px 14px",
                          borderBottom: "1px solid #222",
                          color: "#bdbdbd",
                          fontSize: 12,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {computed.sorted.map((a) => (
                    <tr key={a.id} style={{ borderBottom: "1px solid #161616" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 900 }}>{a.taxYear}</td>
                      <td style={{ padding: "12px 14px" }}>{money(safeNum(a.landValue))}</td>
                      <td style={{ padding: "12px 14px" }}>{money(safeNum(a.buildingValue))}</td>
                      <td style={{ padding: "12px 14px", fontWeight: 900 }}>{money(safeNum(a.assessedValue))}</td>
                      <td style={{ padding: "12px 14px" }}>
                        {a.marketValueEstimate != null ? money(safeNum(a.marketValueEstimate)) : "—"}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#bdbdbd", whiteSpace: "nowrap" }}>
                        {a.createdAt ? dt(a.createdAt as any) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <details style={{ padding: 14 }}>
              <summary style={{ cursor: "pointer", color: "#bdbdbd", fontWeight: 900 }}>Show raw JSON</summary>
              <pre
                style={{
                  marginTop: 10,
                  background: "#0b0b0b",
                  padding: 12,
                  borderRadius: 12,
                  border: "1px solid #222",
                  overflow: "auto",
                }}
              >
                {JSON.stringify(assessments, null, 2)}
              </pre>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}

////////////////////////////////////////////////////////////////
// import React, { useMemo, useState } from "react";
// import {
//   getAssessmentsByParcel,
//   searchParcels,
//   type ParcelSummaryDto,
//   type AssessmentDto,
// } from "../api/client";

// type ViewMode = "all" | "latest";
// type SortKey = "taxYear" | "createdAt" | "assessedValue";
// type SortDir = "desc" | "asc";

// function money(n: number) {
//   return new Intl.NumberFormat("en-CA", {
//     style: "currency",
//     currency: "CAD",
//     maximumFractionDigits: 0,
//   }).format(n);
// }

// function dt(iso: string | Date) {
//   const d = iso instanceof Date ? iso : new Date(iso);
//   if (Number.isNaN(d.getTime())) return String(iso);
//   return d.toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "2-digit" });
// }

// function safeNum(x: any): number {
//   const n = Number(x);
//   return Number.isFinite(n) ? n : 0;
// }

// /**
//  * IMPORTANT:
//  * - Default export so `import ParcelAssessmentLookupPage from ...` works.
//  * - Also export named so `{ ParcelAssessmentLookupPage }` works.
//  */
// export default function ParcelAssessmentLookupPage() {
//   const [query, setQuery] = useState("");
//   const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
//   const [selectedId, setSelectedId] = useState("");

//   const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
//   const [error, setError] = useState<string | null>(null);

//   const [loadingSearch, setLoadingSearch] = useState(false);
//   const [loadingAssessments, setLoadingAssessments] = useState(false);

//   const [viewMode, setViewMode] = useState<ViewMode>("all");
//   const [sortKey, setSortKey] = useState<SortKey>("taxYear");
//   const [sortDir, setSortDir] = useState<SortDir>("desc");

//   const styles = useMemo(() => {
//     const card: React.CSSProperties = {
//       background: "#0b0b0b",
//       border: "1px solid #222",
//       borderRadius: 16,
//       padding: 14,
//     };

//     const row: React.CSSProperties = {
//       display: "flex",
//       gap: 10,
//       flexWrap: "wrap",
//       alignItems: "center",
//     };

//     const input: React.CSSProperties = {
//       width: 520,
//       maxWidth: "75vw",
//       padding: "0.55rem 0.7rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#0b0b0b",
//       color: "#fff",
//       outline: "none",
//     };

//     const select: React.CSSProperties = {
//       width: 520,
//       maxWidth: "75vw",
//       padding: "0.55rem 0.7rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#0b0b0b",
//       color: "#fff",
//       outline: "none",
//     };

//     const btn: React.CSSProperties = {
//       padding: "0.55rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#1c1c1c",
//       color: "#fff",
//       fontWeight: 900,
//       cursor: "pointer",
//       userSelect: "none",
//     };

//     const btnDisabled: React.CSSProperties = { ...btn, opacity: 0.6, cursor: "not-allowed" };

//     const pill: React.CSSProperties = {
//       padding: "6px 10px",
//       borderRadius: 999,
//       border: "1px solid #2a2a2a",
//       background: "#121212",
//       color: "#eaeaea",
//       fontWeight: 900,
//       fontSize: 12,
//       cursor: "pointer",
//       userSelect: "none",
//     };

//     const pillActive: React.CSSProperties = {
//       ...pill,
//       background: "#ffffff",
//       color: "#0b0b0b",
//       border: "1px solid #ffffff",
//     };

//     return { card, row, input, select, btn, btnDisabled, pill, pillActive };
//   }, []);

//   async function doSearch() {
//     setError(null);
//     setAssessments([]);
//     const q = query.trim();
//     if (!q) {
//       setError("Enter an address or parcel number to search.");
//       return;
//     }

//     try {
//       setLoadingSearch(true);
//       const data = await searchParcels(q);
//       setParcels(data ?? []);
//       setSelectedId(data?.[0]?.id ?? "");
//     } catch (e: any) {
//       setError(e?.message ?? "Search failed.");
//     } finally {
//       setLoadingSearch(false);
//     }
//   }

//   async function loadAssessments() {
//     setError(null);
//     setAssessments([]);
//     if (!selectedId) {
//       setError("Select a parcel first.");
//       return;
//     }

//     try {
//       setLoadingAssessments(true);
//       const data = await getAssessmentsByParcel(selectedId);
//       setAssessments(Array.isArray(data) ? data : []);
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load assessments.");
//     } finally {
//       setLoadingAssessments(false);
//     }
//   }

//   const computed = useMemo(() => {
//     const items = [...assessments];

//     // Latest record: prefer max taxYear, then newest createdAt
//     const latest =
//       items
//         .slice()
//         .sort((a, b) => {
//           const ty = safeNum(b.taxYear) - safeNum(a.taxYear);
//           if (ty !== 0) return ty;
//           return new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime();
//         })[0] ?? null;

//     const filtered = viewMode === "latest" ? (latest ? [latest] : []) : items;

//     const dir = sortDir === "desc" ? -1 : 1;
//     const sorted = filtered.sort((a, b) => {
//       if (sortKey === "taxYear") return dir * (safeNum(a.taxYear) - safeNum(b.taxYear));
//       if (sortKey === "assessedValue") return dir * (safeNum(a.assessedValue) - safeNum(b.assessedValue));
//       // createdAt
//       return (
//         dir *
//         (new Date(String(a.createdAt)).getTime() - new Date(String(b.createdAt)).getTime())
//       );
//     });

//     // Summary numbers (over ALL, not filtered)
//     const totalAssessed = items.reduce((s, x) => s + safeNum(x.assessedValue), 0);
//     const totalLand = items.reduce((s, x) => s + safeNum(x.landValue), 0);
//     const totalBldg = items.reduce((s, x) => s + safeNum(x.buildingValue), 0);

//     const years = Array.from(new Set(items.map((x) => safeNum(x.taxYear)))).filter(Boolean).sort((a, b) => b - a);

//     return { latest, sorted, totalAssessed, totalLand, totalBldg, years };
//   }, [assessments, viewMode, sortKey, sortDir]);

//   return (
//     <div>
//       <h2 style={{ margin: 0, fontSize: 26 }}>Parcel Assessment Lookup</h2>
//       <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//         Search parcels, then load and review assessments.
//       </div>

//       {/* Search */}
//       <div style={{ ...styles.row, marginTop: 14 }}>
//         <input
//           style={styles.input}
//           value={query}
//           onChange={(e) => setQuery(e.target.value)}
//           placeholder="123 Main St"
//           onKeyDown={(e) => {
//             if (e.key === "Enter") doSearch();
//           }}
//         />
//         <button
//           style={loadingSearch ? styles.btnDisabled : styles.btn}
//           disabled={loadingSearch}
//           onClick={doSearch}
//         >
//           {loadingSearch ? "Searching..." : "Search Parcels"}
//         </button>
//       </div>

//       {/* Parcel dropdown */}
//       {parcels.length > 0 && (
//         <div style={{ marginTop: 14 }}>
//           <div style={{ color: "#bdbdbd", marginBottom: 8 }}>Select a parcel</div>
//           <select
//             style={styles.select}
//             value={selectedId}
//             onChange={(e) => setSelectedId(e.target.value)}
//           >
//             {parcels.map((p) => (
//               <option key={p.id} value={p.id}>
//                 {p.parcelNumber} | {p.siteAddress} | {Number(p.landAreaSqFt).toLocaleString()} sq ft
//               </option>
//             ))}
//           </select>

//           <div style={{ ...styles.row, marginTop: 10 }}>
//             <button
//               style={loadingAssessments ? styles.btnDisabled : styles.btn}
//               disabled={loadingAssessments}
//               onClick={loadAssessments}
//             >
//               {loadingAssessments ? "Loading..." : "Load Assessments"}
//             </button>

//             <span style={{ color: "#bdbdbd", fontWeight: 800 }}>
//               {assessments.length > 0 ? `${assessments.length} record(s)` : ""}
//             </span>
//           </div>
//         </div>
//       )}

//       {/* Error */}
//       {error && (
//         <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 900 }}>
//           Error: {error}
//         </div>
//       )}

//       {/* Controls + Summary Bar */}
//       {assessments.length > 0 && (
//         <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
//           <div style={styles.card}>
//             <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
//               <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
//                 <span style={{ color: "#bdbdbd", fontWeight: 900 }}>View</span>
//                 <span
//                   style={viewMode === "all" ? styles.pillActive : styles.pill}
//                   onClick={() => setViewMode("all")}
//                 >
//                   All
//                 </span>
//                 <span
//                   style={viewMode === "latest" ? styles.pillActive : styles.pill}
//                   onClick={() => setViewMode("latest")}
//                 >
//                   Latest
//                 </span>

//                 <span style={{ color: "#bdbdbd", fontWeight: 900, marginLeft: 6 }}>Sort</span>
//                 {(["taxYear", "createdAt", "assessedValue"] as SortKey[]).map((k) => (
//                   <span
//                     key={k}
//                     style={sortKey === k ? styles.pillActive : styles.pill}
//                     onClick={() => setSortKey(k)}
//                     title="Click to sort by this column"
//                   >
//                     {k === "taxYear" ? "Tax Year" : k === "createdAt" ? "Created" : "Assessed"}
//                   </span>
//                 ))}

//                 <span
//                   style={styles.pill}
//                   onClick={() => setSortDir((d) => (d === "desc" ? "asc" : "desc"))}
//                   title="Toggle sort direction"
//                 >
//                   {sortDir === "desc" ? "Desc" : "Asc"}
//                 </span>
//               </div>

//               <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
//                 <span style={styles.pill}>
//                   Years: {computed.years.length ? computed.years.join(", ") : "—"}
//                 </span>
//               </div>
//             </div>

//             <div style={{ marginTop: 12, display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
//               <div style={{ background: "#0f0f0f", border: "1px solid #222", borderRadius: 14, padding: 12 }}>
//                 <div style={{ color: "#bdbdbd", fontWeight: 900, fontSize: 12 }}>Latest</div>
//                 <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>
//                   {computed.latest ? computed.latest.taxYear : "—"}
//                 </div>
//                 <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//                   Assessed:{" "}
//                   <span style={{ color: "#fff", fontWeight: 900 }}>
//                     {computed.latest ? money(safeNum(computed.latest.assessedValue)) : "—"}
//                   </span>
//                 </div>
//               </div>

//               <div style={{ background: "#0f0f0f", border: "1px solid #222", borderRadius: 14, padding: 12 }}>
//                 <div style={{ color: "#bdbdbd", fontWeight: 900, fontSize: 12 }}>Totals (all records)</div>
//                 <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{money(computed.totalAssessed)}</div>
//                 <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//                   Land: <span style={{ color: "#fff", fontWeight: 900 }}>{money(computed.totalLand)}</span>
//                   {"  "}·{"  "}
//                   Building: <span style={{ color: "#fff", fontWeight: 900 }}>{money(computed.totalBldg)}</span>
//                 </div>
//               </div>

//               <div style={{ background: "#0f0f0f", border: "1px solid #222", borderRadius: 14, padding: 12 }}>
//                 <div style={{ color: "#bdbdbd", fontWeight: 900, fontSize: 12 }}>Showing</div>
//                 <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>
//                   {computed.sorted.length} record(s)
//                 </div>
//                 <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//                   Mode: <span style={{ color: "#fff", fontWeight: 900 }}>{viewMode}</span>
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Assessments table */}
//           <div style={{ ...styles.card, padding: 0, overflow: "hidden" }}>
//             <div style={{ padding: 14, borderBottom: "1px solid #222" }}>
//               <div style={{ fontWeight: 900, fontSize: 16 }}>Assessments</div>
//               <div style={{ color: "#bdbdbd", marginTop: 4 }}>
//                 Tip: switch to “Latest” view to see only the most recent record.
//               </div>
//             </div>

//             <div style={{ overflowX: "auto" }}>
//               <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
//                 <thead>
//                   <tr style={{ background: "#0f0f0f" }}>
//                     {["Tax Year", "Land", "Building", "Assessed", "Market Estimate", "Created"].map((h) => (
//                       <th
//                         key={h}
//                         style={{
//                           textAlign: "left",
//                           padding: "12px 14px",
//                           borderBottom: "1px solid #222",
//                           color: "#bdbdbd",
//                           fontSize: 12,
//                           whiteSpace: "nowrap",
//                         }}
//                       >
//                         {h}
//                       </th>
//                     ))}
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {computed.sorted.map((a) => (
//                     <tr key={a.id} style={{ borderBottom: "1px solid #161616" }}>
//                       <td style={{ padding: "12px 14px", fontWeight: 900 }}>{a.taxYear}</td>
//                       <td style={{ padding: "12px 14px" }}>{money(safeNum(a.landValue))}</td>
//                       <td style={{ padding: "12px 14px" }}>{money(safeNum(a.buildingValue))}</td>
//                       <td style={{ padding: "12px 14px", fontWeight: 900 }}>{money(safeNum(a.assessedValue))}</td>
//                       <td style={{ padding: "12px 14px" }}>
//                         {a.marketValueEstimate != null ? money(safeNum(a.marketValueEstimate)) : "—"}
//                       </td>
//                       <td style={{ padding: "12px 14px", color: "#bdbdbd", whiteSpace: "nowrap" }}>
//                         {a.createdAt ? dt(a.createdAt as any) : "—"}
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>

//             {/* Optional raw JSON (collapsed) */}
//             <details style={{ padding: 14 }}>
//               <summary style={{ cursor: "pointer", color: "#bdbdbd", fontWeight: 900 }}>
//                 Show raw JSON
//               </summary>
//               <pre style={{ marginTop: 10, background: "#0b0b0b", padding: 12, borderRadius: 12, border: "1px solid #222", overflow: "auto" }}>
//                 {JSON.stringify(assessments, null, 2)}
//               </pre>
//             </details>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// // Named export as well (so either import style works)
// export function ParcelAssessmentLookupPageNamed() {
//   return <ParcelAssessmentLookupPage />;
// }



//////////////////////////////////////////////////////////
// import { useMemo, useState } from "react";
// import {
//   getAssessmentsByParcel,
//   searchParcels,
//   type ParcelSummaryDto
// } from "../api/client";

// export function ParcelAssessmentLookupPage() {
//   const [query, setQuery] = useState("");
//   const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
//   const [selectedId, setSelectedId] = useState<string>("");
//   const [json, setJson] = useState<string>("[]");
//   const [error, setError] = useState<string | null>(null);

//   const styles = useMemo(() => {
//     const btn: React.CSSProperties = {
//       padding: "0.55rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#1c1c1c",
//       color: "#fff",
//       fontWeight: 700,
//       cursor: "pointer"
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

//     return { btn, input };
//   }, []);

//   async function doSearch() {
//     setError(null);
//     setJson("[]");

//     const q = query.trim();
//     if (!q) {
//       setError("Enter an address or parcel number to search.");
//       return;
//     }

//     try {
//       const data = await searchParcels(q);
//       setParcels(data);
//       setSelectedId(data?.[0]?.id ?? "");
//     } catch (e: any) {
//       setError(e?.message ?? "Parcel search failed.");
//     }
//   }

//   async function loadAssessments() {
//     setError(null);

//     if (!selectedId) {
//       setError("Select a parcel first.");
//       return;
//     }

//     try {
//       const assessments = await getAssessmentsByParcel(selectedId);
//       setJson(JSON.stringify(assessments, null, 2));
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load assessments.");
//     }
//   }

//   return (
//     <div>
//       <h2 style={{ margin: 0, fontSize: 26 }}>
//         Parcel Assessment Lookup
//       </h2>

//       <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//         Search parcels, then load their assessments.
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
//         <input
//           style={styles.input}
//           value={query}
//           onChange={(e) => setQuery(e.target.value)}
//           placeholder="123 Main St or Parcel #"
//         />
//         <button style={styles.btn} onClick={doSearch}>
//           Search Parcels
//         </button>
//       </div>

//       {parcels.length > 0 && (
//         <div style={{ marginTop: 14 }}>
//           <div style={{ color: "#bdbdbd", marginBottom: 8 }}>
//             Select a parcel
//           </div>

//           <select
//             value={selectedId}
//             onChange={(e) => setSelectedId(e.target.value)}
//             style={{
//               width: 520,
//               maxWidth: "75vw",
//               padding: "0.55rem 0.7rem",
//               borderRadius: 10,
//               border: "1px solid #2a2a2a",
//               background: "#0b0b0b",
//               color: "#fff"
//             }}
//           >
//             {parcels.map((p) => (
//               <option key={p.id} value={p.id}>
//                 {p.parcelNumber} | {p.siteAddress} |{" "}
//                 {Number(p.landAreaSqFt).toLocaleString()} sq ft
//               </option>
//             ))}
//           </select>

//           <div style={{ marginTop: 10 }}>
//             <button style={styles.btn} onClick={loadAssessments}>
//               Load Assessments
//             </button>
//           </div>
//         </div>
//       )}

//       {error && (
//         <div
//           style={{
//             marginTop: 12,
//             color: "#ff7b7b",
//             fontWeight: 700
//           }}
//         >
//           Error: {error}
//         </div>
//       )}

//       <pre
//         style={{
//           marginTop: 14,
//           background: "#0b0b0b",
//           padding: 14,
//           borderRadius: 12,
//           border: "1px solid #222",
//           overflow: "auto"
//         }}
//       >
//         {json}
//       </pre>
//     </div>
//   );
// }
