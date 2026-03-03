// frontend/src/pages/SalesLookupPage.tsx
import React, { useMemo, useState } from "react";
import {
  getSalesByParcel,
  searchParcels,
  type ParcelSummaryDto,
  type SaleDto
} from "../api/client";

function money(n: number) {
  try {
    return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
  } catch {
    return `$${n.toLocaleString()}`;
  }
}

function pct(n: number) {
  return `${(n * 100).toFixed(2)}%`;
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

function toCsv(rows: SaleDto[]) {
  const header = ["id", "saleDate", "salePrice", "assessmentToSaleRatio"];
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.id,
        new Date(r.saleDate).toISOString(),
        r.salePrice,
        r.assessmentToSaleRatio
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(",")
    )
  ];
  return lines.join("\n");
}

export default function SalesLookupPage() {
  const [query, setQuery] = useState("");
  const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [sales, setSales] = useState<SaleDto[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingSales, setLoadingSales] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    const th: React.CSSProperties = {
      textAlign: "left",
      padding: "10px 10px",
      color: "#d6d6d6",
      borderBottom: "1px solid #222",
      fontWeight: 900
    };
    const td: React.CSSProperties = {
      padding: "10px 10px",
      borderBottom: "1px solid #1a1a1a",
      color: "#f1f1f1",
      verticalAlign: "top"
    };
    return { btn, btnGhost, input, card, th, td };
  }, []);

  async function doSearch() {
    setError(null);
    const q = query.trim();
    if (!q) return setError("Enter an address or parcel number to search.");

    try {
      setLoadingSearch(true);
      const data = await searchParcels(q);
      setParcels(data);
      setSelectedId(data?.[0]?.id ?? "");
      setSales([]);
    } catch (e: any) {
      setError(e?.message ?? "Search failed.");
    } finally {
      setLoadingSearch(false);
    }
  }

  async function loadSales() {
    setError(null);
    if (!selectedId) return setError("Select a parcel first.");

    try {
      setLoadingSales(true);
      const data = await getSalesByParcel(selectedId);
      setSales(data);
    } catch (e: any) {
      setError(e?.message ?? "Load failed.");
    } finally {
      setLoadingSales(false);
    }
  }

  const selectedParcel = parcels.find((p) => p.id === selectedId);

  return (
    <div>
      <h2 style={{ margin: 0, fontSize: 26 }}>Sales Lookup</h2>
      <div style={{ color: "#bdbdbd", marginTop: 6 }}>
        Search parcels, select one, then load its sales.
      </div>

      <div
        style={{
          marginTop: 14,
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center"
        }}
      >
        <input
          style={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="123 Main St"
        />
        <button style={styles.btn} onClick={doSearch} disabled={loadingSearch}>
          {loadingSearch ? "Searching..." : "Search Parcels"}
        </button>
      </div>

      {parcels.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ color: "#bdbdbd", marginBottom: 8 }}>Select a parcel</div>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            style={{
              width: 520,
              maxWidth: "75vw",
              padding: "0.55rem 0.7rem",
              borderRadius: 10,
              border: "1px solid #2a2a2a",
              background: "#0b0b0b",
              color: "#fff"
            }}
          >
            {parcels.map((p) => (
              <option key={p.id} value={p.id}>
                {p.parcelNumber} | {p.siteAddress} |{" "}
                {Number(p.landAreaSqFt).toLocaleString()} sq ft
              </option>
            ))}
          </select>

          <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button style={styles.btn} onClick={loadSales} disabled={loadingSales}>
              {loadingSales ? "Loading..." : "Load Sales"}
            </button>

            {sales.length > 0 && (
              <>
                <button
                  style={styles.btnGhost}
                  onClick={() =>
                    downloadBlob(
                      `sales_${selectedParcel?.parcelNumber ?? selectedId}.json`,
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
                      `sales_${selectedParcel?.parcelNumber ?? selectedId}.csv`,
                      toCsv(sales),
                      "text/csv"
                    )
                  }
                >
                  Download CSV
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {error && (
        <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 800 }}>
          Error: {error}
        </div>
      )}

      {sales.length > 0 && (
        <div style={{ marginTop: 14, ...styles.card }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <div style={{ fontWeight: 900, fontSize: 16 }}>
              Sales ({sales.length})
            </div>
            <div style={{ color: "#bdbdbd" }}>
              Parcel: {selectedParcel?.parcelNumber ?? selectedId}
            </div>
          </div>

          <div style={{ overflowX: "auto", marginTop: 10 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={styles.th}>Sale date</th>
                  <th style={styles.th}>Sale price</th>
                  <th style={styles.th}>Assessment/Sale</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td style={styles.td}>{new Date(s.saleDate).toLocaleDateString()}</td>
                    <td style={styles.td}>{money(s.salePrice)}</td>
                    <td style={styles.td}>{pct(s.assessmentToSaleRatio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 10, color: "#bdbdbd" }}>
            Ratio uses the latest assessment for the parcel divided by sale price.
          </div>
        </div>
      )}

      {parcels.length > 0 && sales.length === 0 && !loadingSales && (
        <div style={{ marginTop: 14, color: "#bdbdbd" }}>
          No sales loaded yet. Click “Load Sales”.
        </div>
      )}
    </div>
  );
}



////////////////////////////////////////////////////////////////////////////////////
/// // frontend/src/pages/SalesLookupPage.tsx
// import { useMemo, useState } from "react";
// import {
//   searchParcels,
//   getSalesByParcel,
//   createSale,
//   type ParcelSummaryDto,
//   type SaleDto,
// } from "../api/client";

// function downloadBlob(filename: string, content: string, mime: string) {
//   const blob = new Blob([content], { type: mime });
//   const url = URL.createObjectURL(blob);
//   const a = document.createElement("a");
//   a.href = url;
//   a.download = filename;
//   a.click();
//   URL.revokeObjectURL(url);
// }

// function toCsv(rows: SaleDto[]) {
//   const header = ["id", "saleDate", "salePrice", "assessmentToSaleRatio"];
//   const lines = [
//     header.join(","),
//     ...rows.map((r) =>
//       [
//         r.id,
//         r.saleDate,
//         r.salePrice,
//         r.assessmentToSaleRatio,
//       ]
//         .map((v) => `"${String(v).replaceAll('"', '""')}"`)
//         .join(",")
//     ),
//   ];
//   return lines.join("\n");
// }

// export function SalesLookupPage() {
//   const [query, setQuery] = useState("");
//   const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
//   const [selectedId, setSelectedId] = useState<string>("");

//   const [sales, setSales] = useState<SaleDto[]>([]);
//   const [error, setError] = useState<string | null>(null);

//   const [loadingSearch, setLoadingSearch] = useState(false);
//   const [loadingSales, setLoadingSales] = useState(false);

//   // Create Sale form
//   const [saleDate, setSaleDate] = useState<string>(""); // YYYY-MM-DD
//   const [salePrice, setSalePrice] = useState<string>("510000");
//   const [isArmsLength, setIsArmsLength] = useState<boolean>(true);
//   const [creating, setCreating] = useState(false);

//   const styles = useMemo(() => {
//     const btn: React.CSSProperties = {
//       padding: "0.55rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: "#1c1c1c",
//       color: "#fff",
//       fontWeight: 900,
//       cursor: "pointer",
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
//     const card: React.CSSProperties = {
//       marginTop: 16,
//       padding: 16,
//       borderRadius: 16,
//       border: "1px solid #222",
//       background: "linear-gradient(180deg,#0f0f0f,#0b0b0b)",
//       boxShadow: "0 0 0 1px rgba(255,255,255,0.03) inset",
//     };
//     const label: React.CSSProperties = {
//       color: "#d0d0d0",
//       fontWeight: 800,
//       marginBottom: 6,
//       display: "block",
//     };
//     return { btn, input, card, label };
//   }, []);

//   async function doSearch() {
//     setError(null);
//     setSales([]);
//     const q = query.trim();
//     if (!q) return setError("Enter an address or parcel number to search.");

//     try {
//       setLoadingSearch(true);
//       const data = await searchParcels(q);
//       setParcels(data);
//       setSelectedId(data?.[0]?.id ?? "");
//     } catch (e: any) {
//       setError(e?.message ?? "Search failed.");
//     } finally {
//       setLoadingSearch(false);
//     }
//   }

//   async function loadSales() {
//     setError(null);
//     if (!selectedId) return setError("Select a parcel first.");

//     try {
//       setLoadingSales(true);
//       const s = await getSalesByParcel(selectedId);
//       setSales(s);
//     } catch (e: any) {
//       setError(e?.message ?? "Load sales failed.");
//     } finally {
//       setLoadingSales(false);
//     }
//   }

//   async function onCreateSale() {
//     setError(null);
//     if (!selectedId) return setError("Select a parcel first.");

//     const priceNum = Number(salePrice);
//     if (!saleDate) return setError("Pick a sale date.");
//     if (!Number.isFinite(priceNum) || priceNum <= 0) return setError("Sale price must be > 0.");

//     const iso = new Date(`${saleDate}T00:00:00Z`).toISOString();

//     try {
//       setCreating(true);
//       await createSale({
//         parcelId: selectedId,
//         saleDate: iso,
//         salePrice: priceNum,
//         isArmsLength,
//       });
//       await loadSales();
//     } catch (e: any) {
//       setError(e?.message ?? "Create sale failed.");
//     } finally {
//       setCreating(false);
//     }
//   }

//   const sorted = [...sales].sort((a, b) => (a.saleDate < b.saleDate ? 1 : -1));

//   return (
//     <div>
//       <h2 style={{ margin: 0, fontSize: 26 }}>Sales Lookup</h2>
//       <div style={{ color: "#bdbdbd", marginTop: 6 }}>
//         Search a parcel, then load its sales. You can also add a sale.
//       </div>

//       <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
//         <input
//           style={styles.input}
//           value={query}
//           onChange={(e) => setQuery(e.target.value)}
//           placeholder="123 Main St"
//         />
//         <button style={styles.btn} onClick={doSearch} disabled={loadingSearch}>
//           {loadingSearch ? "Searching..." : "Search Parcels"}
//         </button>
//       </div>

//       {parcels.length > 0 && (
//         <div style={styles.card}>
//           <span style={styles.label}>Select a parcel</span>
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
//               color: "#fff",
//             }}
//           >
//             {parcels.map((p) => (
//               <option key={p.id} value={p.id}>
//                 {p.parcelNumber} | {p.siteAddress} | {Number(p.landAreaSqFt).toLocaleString()} sq ft
//               </option>
//             ))}
//           </select>

//           <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
//             <button style={styles.btn} onClick={loadSales} disabled={loadingSales}>
//               {loadingSales ? "Loading..." : "Load Sales"}
//             </button>

//             {sales.length > 0 && (
//               <>
//                 <button
//                   style={styles.btn}
//                   onClick={() => downloadBlob("sales.json", JSON.stringify(sorted, null, 2), "application/json")}
//                 >
//                   Download JSON
//                 </button>
//                 <button
//                   style={styles.btn}
//                   onClick={() => downloadBlob("sales.csv", toCsv(sorted), "text/csv")}
//                 >
//                   Download CSV
//                 </button>
//               </>
//             )}
//           </div>

//           <div style={{ marginTop: 16, borderTop: "1px solid #222", paddingTop: 14 }}>
//             <div style={{ fontWeight: 900, marginBottom: 10 }}>Add Sale</div>

//             <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
//               <input
//                 style={{ ...styles.input, width: 220 }}
//                 type="date"
//                 value={saleDate}
//                 onChange={(e) => setSaleDate(e.target.value)}
//               />
//               <input
//                 style={{ ...styles.input, width: 220 }}
//                 type="number"
//                 value={salePrice}
//                 onChange={(e) => setSalePrice(e.target.value)}
//                 placeholder="Sale Price"
//               />
//               <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#d6d6d6", fontWeight: 800 }}>
//                 <input
//                   type="checkbox"
//                   checked={isArmsLength}
//                   onChange={(e) => setIsArmsLength(e.target.checked)}
//                 />
//                 Arms-length
//               </label>
//               <button style={styles.btn} onClick={onCreateSale} disabled={creating}>
//                 {creating ? "Saving..." : "Create Sale"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {error && (
//         <div style={{ marginTop: 12, color: "#ff7b7b", fontWeight: 800 }}>
//           Error: {error}
//         </div>
//       )}

//       {sales.length > 0 && (
//         <div style={{ marginTop: 16, overflowX: "auto", border: "1px solid #222", borderRadius: 14 }}>
//           <table style={{ width: "100%", borderCollapse: "collapse" }}>
//             <thead>
//               <tr style={{ background: "#101010" }}>
//                 <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #222" }}>Sale Date</th>
//                 <th style={{ textAlign: "right", padding: 12, borderBottom: "1px solid #222" }}>Sale Price</th>
//                 <th style={{ textAlign: "right", padding: 12, borderBottom: "1px solid #222" }}>Assess/Sale</th>
//                 <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #222" }}>Id</th>
//               </tr>
//             </thead>
//             <tbody>
//               {sorted.map((s) => (
//                 <tr key={s.id}>
//                   <td style={{ padding: 12, borderBottom: "1px solid #1c1c1c" }}>
//                     {new Date(s.saleDate).toLocaleDateString()}
//                   </td>
//                   <td style={{ padding: 12, borderBottom: "1px solid #1c1c1c", textAlign: "right" }}>
//                     {Number(s.salePrice).toLocaleString(undefined, {
//                       style: "currency",
//                       currency: "USD",
//                     })}
//                   </td>
//                   <td style={{ padding: 12, borderBottom: "1px solid #1c1c1c", textAlign: "right" }}>
//                     {Number(s.assessmentToSaleRatio).toFixed(3)}
//                   </td>
//                   <td style={{ padding: 12, borderBottom: "1px solid #1c1c1c", fontFamily: "monospace", opacity: 0.9 }}>
//                     {s.id}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       )}

//       {parcels.length > 0 && !loadingSales && sales.length === 0 && (
//         <div style={{ marginTop: 14, color: "#bdbdbd" }}>
//           No sales loaded yet. Click <strong>Load Sales</strong>.
//         </div>
//       )}
//     </div>
//   );
// }
