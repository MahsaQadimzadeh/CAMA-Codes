import { useState } from "react";
import { searchParcels, deleteParcel, ParcelSummaryDto } from "../api/client";

export function ParcelLookupPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ParcelSummaryDto[]>([]);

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
        setError("No parcels found for that query.");
      } else {
        setResults(data);
      }
    } catch (err: any) {
      setError(err.message ?? "Unexpected error contacting the API.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this parcel (and its assessments)?")) return;

    try {
      await deleteParcel(id);
      setResults((current) => current.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.message ?? "Failed to delete parcel.");
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: "2rem auto", fontFamily: "system-ui" }}>
      <h1>Parcel Assessment Lookup</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
        <label>
          Parcel / Address / ID:
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginLeft: "0.5rem", padding: "0.25rem 0.5rem", minWidth: 260 }}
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
        <table
          style={{
            borderCollapse: "collapse",
            width: "100%",
            fontSize: "0.95rem",
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "left",
                  padding: "0.4rem",
                }}
              >
                Parcel #
              </th>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "left",
                  padding: "0.4rem",
                }}
              >
                Address
              </th>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "right",
                  padding: "0.4rem",
                }}
              >
                Land value
              </th>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "right",
                  padding: "0.4rem",
                }}
              >
                Building value
              </th>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "right",
                  padding: "0.4rem",
                }}
              >
                Total assessed
              </th>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "center",
                  padding: "0.4rem",
                }}
              >
                Risk band
              </th>
              <th
                style={{
                  borderBottom: "1px solid #ccc",
                  textAlign: "center",
                  padding: "0.4rem",
                }}
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((p) => {
              const a = p.latestAssessment;
              return (
                <tr key={p.id}>
                  <td style={{ padding: "0.35rem 0.4rem" }}>{p.parcelNumber}</td>
                  <td style={{ padding: "0.35rem 0.4rem" }}>{p.siteAddress}</td>
                  <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
                    {a && a.landValue != null
                      ? `$${a.landValue.toLocaleString()}`
                      : "-"}
                  </td>
                  <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
                    {a && a.buildingValue != null
                      ? `$${a.buildingValue.toLocaleString()}`
                      : "-"}
                  </td>
                  <td style={{ padding: "0.35rem 0.4rem", textAlign: "right" }}>
                    {a && a.assessedValue != null
                      ? `$${a.assessedValue.toLocaleString()}`
                      : "-"}
                  </td>
                  <td style={{ padding: "0.35rem 0.4rem", textAlign: "center" }}>
                    {a?.riskBand ?? "-"}
                  </td>
                  <td
                    style={{
                      padding: "0.35rem 0.4rem",
                      textAlign: "center",
                      whiteSpace: "nowrap",
                    }}
                  >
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
