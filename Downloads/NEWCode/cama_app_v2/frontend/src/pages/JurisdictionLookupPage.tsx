// frontend/src/pages/JurisdictionLookupPage.tsx
import React, { useMemo, useState } from "react";
import { getParcel, searchParcels, type ParcelSummaryDto } from "../api/client";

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
      header
        .map((k) => `"${String(r[k] ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
  ];
  return lines.join("\n");
}

export default function JurisdictionLookupPage() {
  const [query, setQuery] = useState("");
  const [parcels, setParcels] = useState<ParcelSummaryDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  const [jurisdiction, setJurisdiction] = useState<{
    parcelId: string;
    parcelNumber?: string | null;
    siteAddress?: string | null;
    jurisdictionId: string | null;
    jurisdictionName: string | null;
  } | null>(null);

  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loading, setLoading] = useState(false);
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
    return { btn, btnGhost, input, card };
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
      setJurisdiction(null);
    } catch (e: any) {
      setError(e?.message ?? "Search failed.");
    } finally {
      setLoadingSearch(false);
    }
  }

  async function loadJurisdiction() {
    setError(null);
    if (!selectedId) return setError("Select a parcel first.");

    try {
      setLoading(true);
      const parcel = await getParcel(selectedId);

      const summary = parcels.find((p) => p.id === selectedId);

      const payload = {
        parcelId: selectedId,
        parcelNumber: summary?.parcelNumber ?? parcel?.parcelNumber ?? null,
        siteAddress: summary?.siteAddress ?? parcel?.siteAddress ?? null,
        jurisdictionId: parcel?.jurisdictionId ?? null,
        jurisdictionName:
          parcel?.jurisdiction ??
          summary?.jurisdictionName ??
          null
      };

      setJurisdiction(payload);
    } catch (e: any) {
      setError(e?.message ?? "Load failed.");
    } finally {
      setLoading(false);
    }
  }

  const selectedParcel = parcels.find((p) => p.id === selectedId);

  return (
    <div>
      <h2 style={{ margin: 0, fontSize: 26 }}>Jurisdiction Lookup</h2>
      <div style={{ color: "#bdbdbd", marginTop: 6 }}>
        Search parcels, select one, then view its jurisdiction.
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
            <button style={styles.btn} onClick={loadJurisdiction} disabled={loading}>
              {loading ? "Loading..." : "Load Jurisdiction"}
            </button>

            {jurisdiction && (
              <>
                <button
                  style={styles.btnGhost}
                  onClick={() =>
                    downloadBlob(
                      `jurisdiction_${selectedParcel?.parcelNumber ?? selectedId}.json`,
                      JSON.stringify(jurisdiction, null, 2),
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
                      `jurisdiction_${selectedParcel?.parcelNumber ?? selectedId}.csv`,
                      toCsv([jurisdiction]),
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

      {jurisdiction && (
        <div style={{ marginTop: 14, ...styles.card }}>
          <div style={{ fontWeight: 900, marginBottom: 10 }}>Jurisdiction</div>
          <div style={{ color: "#eaeaea", lineHeight: 1.65 }}>
            <div>
              <span style={{ color: "#bdbdbd" }}>Parcel:</span>{" "}
              {jurisdiction.parcelNumber ?? "—"} | {jurisdiction.siteAddress ?? "—"}
            </div>
            <div>
              <span style={{ color: "#bdbdbd" }}>Jurisdiction name:</span>{" "}
              {jurisdiction.jurisdictionName ?? "—"}
            </div>
            <div>
              <span style={{ color: "#bdbdbd" }}>Jurisdiction ID:</span>{" "}
              {jurisdiction.jurisdictionId ?? "—"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
