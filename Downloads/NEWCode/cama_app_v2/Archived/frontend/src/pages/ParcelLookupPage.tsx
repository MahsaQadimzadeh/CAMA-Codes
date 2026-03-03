// frontend/src/pages/ParcelLookupPage.tsx
import { useEffect, useMemo, useState } from "react";
import {
  getAssessmentsByParcel,
  getParcel,
  searchParcels,
  type Assessment,
  type Parcel,
} from "../api/client";

type TabKey = "overview" | "assessments";

export function ParcelLookupPage() {
  const [query, setQuery] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [results, setResults] = useState<Parcel[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Parcel | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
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
      setAssessments([]);
      setTab("overview");

      if (!data || data.length === 0) setError("No parcels found for that query.");
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error contacting the API.");
    } finally {
      setLoadingSearch(false);
    }
  };

  // Load parcel + assessments when selected
  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;
    setLoadingDetail(true);
    setError(null);

    (async () => {
      try {
        const [parcel, a] = await Promise.all([
          getParcel(selectedId),
          getAssessmentsByParcel(selectedId),
        ]);

        if (cancelled) return;

        setSelectedDetail(parcel);
        setAssessments(a ?? []);
      } catch (e: any) {
        if (cancelled) return;
        setSelectedDetail(null);
        setAssessments([]);
        setError(e?.message ?? "Failed to load parcel details.");
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

  const latestAssessment = useMemo(() => {
    if (!assessments.length) return null;
    const copy = [...assessments];
    copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return copy[0];
  }, [assessments]);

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
        <h2 style={{ margin: 0, fontSize: 26 }}>CAMA Parcel Viewer</h2>
        <div style={{ color: "#bdbdbd", marginTop: 6 }}>
          Search by parcel number, site address, or GUID.
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            marginTop: 14,
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span style={{ color: "#e7e7e7", fontWeight: 700 }}>Query:</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="123-456-789 or 123 Main St or a GUID"
              style={{
                width: 520,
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
              Click a row to load parcel details and assessments.
            </div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#0c0c0c" }}>
                <th style={styles.th}>Parcel #</th>
                <th style={styles.th}>Address</th>
                <th style={{ ...styles.th, textAlign: "right" }}>Land area (sq ft)</th>
              </tr>
            </thead>

            <tbody>
              {results.map((p) => {
                const isSelected = selectedId === p.id;

                return (
                  <tr
                    key={p.id}
                    onClick={() => {
                      setSelectedId(p.id);
                      setTab("overview");
                    }}
                    style={{
                      background: isSelected ? "#141414" : "#101010",
                      cursor: "pointer",
                    }}
                  >
                    <td style={styles.td}>{p.parcelNumber}</td>
                    <td style={styles.td}>{p.siteAddress}</td>
                    <td style={{ ...styles.td, textAlign: "right" }}>
                      {Number(p.landAreaSqFt).toLocaleString()}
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

      {/* Detail */}
      {selectedId && (
        <div style={{ ...styles.card, marginTop: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>Selected parcel</div>
              <div style={{ color: "#bdbdbd", marginTop: 6 }}>
                Parcel ID: <code style={{ color: "#fff" }}>{selectedId}</code>
              </div>
            </div>

            <div style={{ color: "#bdbdbd", marginTop: 6 }}>
              {loadingDetail ? "Loading…" : selectedDetail ? "Loaded" : "Not loaded"}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            {(["overview", "assessments"] as TabKey[]).map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} style={styles.tabBtn(tab === k)}>
                {k[0].toUpperCase() + k.slice(1)}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 14 }}>
            {!loadingDetail && !selectedDetail && (
              <div style={{ color: "#ff7b7b", fontWeight: 700 }}>
                Could not load parcel details from <code>GET /api/Parcels/{`{id}`}</code>.
                <div style={{ marginTop: 8 }}>
                  Check <code>docker logs -n 200 cama_api</code> for the exception.
                </div>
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
                        Land area:{" "}
                        <strong>{Number(selectedDetail.landAreaSqFt).toLocaleString()}</strong> sq ft
                      </div>
                      <div style={{ marginTop: 6 }}>
                        Lat/Lon:{" "}
                        <strong>
                          {selectedDetail.latitude ?? "—"} / {selectedDetail.longitude ?? "—"}
                        </strong>
                      </div>
                    </div>

                    <div style={{ ...styles.card, background: "#0b0b0b" }}>
                      <div style={{ fontWeight: 900, fontSize: 16 }}>Latest Assessment</div>
                      {latestAssessment ? (
                        <div style={{ marginTop: 10 }}>
                          <div>
                            Tax year: <strong>{latestAssessment.taxYear}</strong>
                          </div>
                          <div>
                            Land: <strong>{money(latestAssessment.landValue)}</strong>
                          </div>
                          <div>
                            Building: <strong>{money(latestAssessment.buildingValue)}</strong>
                          </div>
                          <div>
                            Total: <strong>{money(latestAssessment.totalAssessedValue)}</strong>
                          </div>
                        </div>
                      ) : (
                        <div style={{ marginTop: 10, color: "#bdbdbd" }}>
                          No assessments found for this parcel.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {tab === "assessments" && (
                  <div style={{ ...styles.card, background: "#0b0b0b" }}>
                    <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 10 }}>
                      Assessments ({assessments.length})
                    </div>

                    {assessments.length === 0 ? (
                      <div style={{ color: "#bdbdbd" }}>No assessments recorded.</div>
                    ) : (
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr>
                            <th style={styles.th}>Created</th>
                            <th style={styles.th}>Tax year</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Land</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Building</th>
                            <th style={{ ...styles.th, textAlign: "right" }}>Total</th>
                          </tr>
                        </thead>

                        <tbody>
  {[...assessments]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map((a) => (
      <tr key={a.id}>
        <td style={styles.td}>{new Date(a.createdAt).toLocaleString()}</td>
        <td style={styles.td}>{a.taxYear}</td>
        <td style={{ ...styles.td, textAlign: "right" }}>
          {money(a.landValue)}
        </td>
        <td style={{ ...styles.td, textAlign: "right" }}>
          {money(a.buildingValue)}
        </td>
        <td style={{ ...styles.td, textAlign: "right" }}>
          {money(a.assessedValue)}
        </td>
      </tr>
    ))}
</tbody>

                      </table>
                    )}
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
