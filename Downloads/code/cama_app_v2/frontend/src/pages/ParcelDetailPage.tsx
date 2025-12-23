import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getParcel, ParcelDetailDto } from "../api/client";

type TabKey = "overview" | "owner" | "jurisdiction" | "assessments" | "sales";

export function ParcelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ParcelDetailDto | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    getParcel(id)
      .then(setData)
      .catch((e) => setError(e?.message ?? "Failed to load parcel."))
      .finally(() => setLoading(false));
  }, [id]);

  const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
  const tabs = useMemo(
    () => [
      { key: "overview" as const, label: "Overview" },
      { key: "owner" as const, label: "Owner" },
      { key: "jurisdiction" as const, label: "Jurisdiction" },
      { key: "assessments" as const, label: `Assessments (${data?.assessments?.length ?? 0})` },
      { key: "sales" as const, label: `Sales (${data?.sales?.length ?? 0})` },
    ],
    [data]
  );

  if (loading) return <div style={{ maxWidth: 1100, margin: "2rem auto" }}>Loading…</div>;
  if (error) return <div style={{ maxWidth: 1100, margin: "2rem auto", color: "red" }}>Error: {error}</div>;
  if (!data) return <div style={{ maxWidth: 1100, margin: "2rem auto" }}>No data.</div>;

  return (
    <div style={{ maxWidth: 1100, margin: "2rem auto", fontFamily: "system-ui" }}>
      <div style={{ marginBottom: 12 }}>
        <Link to="/lookup">← Back to search</Link>
      </div>

      <h1 style={{ marginBottom: 4 }}>{data.parcelNumber}</h1>
      <div style={{ color: "#666", marginBottom: 16 }}>{data.siteAddress}</div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, borderBottom: "1px solid #ddd", marginBottom: 16 }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "0.5rem 0.8rem",
              border: "none",
              borderBottom: tab === t.key ? "3px solid #111" : "3px solid transparent",
              background: "transparent",
              cursor: "pointer",
              fontWeight: tab === t.key ? 700 : 500,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
            <div><b>Land area (sq ft):</b> {data.landAreaSqFt}</div>
            <div><b>Latitude:</b> {data.latitude ?? "-"}</div>
            <div><b>Longitude:</b> {data.longitude ?? "-"}</div>
          </div>
          <div style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
            <div><b>Owner:</b> {data.ownerName ?? "-"}</div>
            <div><b>Jurisdiction:</b> {data.jurisdictionName ?? "-"}</div>
          </div>
        </div>
      )}

      {tab === "owner" && (
        <div style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
          <div><b>Owner name:</b> {data.ownerName ?? "-"}</div>
          <div><b>Owner ID:</b> {data.ownerId ?? "-"}</div>
        </div>
      )}

      {tab === "jurisdiction" && (
        <div style={{ border: "1px solid #ddd", borderRadius: 10, padding: 12 }}>
          <div><b>Jurisdiction name:</b> {data.jurisdictionName ?? "-"}</div>
          <div><b>Jurisdiction ID:</b> {data.jurisdictionId ?? "-"}</div>
        </div>
      )}

      {tab === "assessments" && (
        <div style={{ border: "1px solid #ddd", borderRadius: 10, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f6f6f6" }}>
              <tr>
                <th style={{ textAlign: "left", padding: 10 }}>Tax year</th>
                <th style={{ textAlign: "right", padding: 10 }}>Land</th>
                <th style={{ textAlign: "right", padding: 10 }}>Building</th>
                <th style={{ textAlign: "right", padding: 10 }}>Assessed</th>
              </tr>
            </thead>
            <tbody>
              {(data.assessments ?? []).length === 0 ? (
                <tr><td colSpan={4} style={{ padding: 12, color: "#666" }}>No assessments.</td></tr>
              ) : (
                [...data.assessments]
                  .sort((a, b) => b.taxYear - a.taxYear)
                  .map((a) => (
                    <tr key={a.id} style={{ borderTop: "1px solid #eee" }}>
                      <td style={{ padding: 10 }}>{a.taxYear}</td>
                      <td style={{ padding: 10, textAlign: "right" }}>{money(a.landValue)}</td>
                      <td style={{ padding: 10, textAlign: "right" }}>{money(a.buildingValue)}</td>
                      <td style={{ padding: 10, textAlign: "right" }}>{money(a.assessedValue)}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "sales" && (
        <div style={{ border: "1px solid #ddd", borderRadius: 10, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f6f6f6" }}>
              <tr>
                <th style={{ textAlign: "left", padding: 10 }}>Date</th>
                <th style={{ textAlign: "right", padding: 10 }}>Price</th>
                <th style={{ textAlign: "right", padding: 10 }}>Ratio</th>
              </tr>
            </thead>
            <tbody>
              {(data.sales ?? []).length === 0 ? (
                <tr><td colSpan={3} style={{ padding: 12, color: "#666" }}>No sales.</td></tr>
              ) : (
                [...data.sales]
                  .sort((a, b) => new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime())
                  .map((s) => (
                    <tr key={s.id} style={{ borderTop: "1px solid #eee" }}>
                      <td style={{ padding: 10 }}>{new Date(s.saleDate).toLocaleDateString()}</td>
                      <td style={{ padding: 10, textAlign: "right" }}>{money(s.salePrice)}</td>
                      <td style={{ padding: 10, textAlign: "right" }}>{s.salesRatio ?? "-"}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
