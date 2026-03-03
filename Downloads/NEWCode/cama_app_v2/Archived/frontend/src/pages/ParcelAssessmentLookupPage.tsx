// frontend/src/pages/ParcelAssessmentLookupPage.tsx
import { useState } from "react";
import { searchParcels, getAssessmentsByParcel, ParcelSummaryDto, AssessmentDto } from "../api/client";

export function ParcelAssessmentLookupPage() {
  const [query, setQuery] = useState("");
  const [parcels, setParcels] = useState<ParcelSummaryDto[] | null>(null);
  const [selectedParcelId, setSelectedParcelId] = useState<string>("");
  const [assessments, setAssessments] = useState<AssessmentDto[] | null>(null);

  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingAssessments, setLoadingAssessments] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setParcels(null);
    setSelectedParcelId("");
    setAssessments(null);

    const q = query.trim();
    if (!q) {
      setError("Enter an address or parcel number.");
      return;
    }

    try {
      setLoadingSearch(true);
      const results = await searchParcels(q);

      if (!results || results.length === 0) {
        setError("No parcels found for that search.");
        return;
      }

      setParcels(results);

      // Auto-select first result to make it fast
      setSelectedParcelId(results[0].id);
    } catch (err: any) {
      setError(err?.message ?? "Failed to search parcels.");
    } finally {
      setLoadingSearch(false);
    }
  };

  const onLoadAssessments = async () => {
    setError(null);
    setAssessments(null);

    if (!selectedParcelId) {
      setError("Select a parcel first.");
      return;
    }

    try {
      setLoadingAssessments(true);
      const data = await getAssessmentsByParcel(selectedParcelId);
      setAssessments(data);
    } catch (err: any) {
      setError(err?.message ?? "Failed to fetch assessments.");
    } finally {
      setLoadingAssessments(false);
    }
  };

  return (
    <div style={{ marginTop: 24 }}>
      <h2 style={{ margin: 0 }}>Parcel Assessment Lookup</h2>

      <form
        onSubmit={onSearch}
        style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by address or parcel number (example: 123 Main St)"
          style={{ width: 520, maxWidth: "80vw", padding: 8 }}
        />
        <button type="submit" disabled={loadingSearch}>
          {loadingSearch ? "Searching..." : "Search Parcels"}
        </button>
      </form>

      {error && <div style={{ marginTop: 12, color: "crimson" }}>{error}</div>}

      {parcels && (
        <div style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 600 }}>Select a parcel</div>

          <select
            value={selectedParcelId}
            onChange={(e) => setSelectedParcelId(e.target.value)}
            style={{ width: 720, maxWidth: "95vw", padding: 8 }}
          >
            {parcels.map((p) => (
              <option key={p.id} value={p.id}>
                {p.parcelNumber} | {p.siteAddress} | {p.landAreaSqFt?.toLocaleString?.() ?? p.landAreaSqFt} sq ft
              </option>
            ))}
          </select>

          <div style={{ marginTop: 10 }}>
            <button onClick={onLoadAssessments} disabled={loadingAssessments}>
              {loadingAssessments ? "Loading..." : "Load Assessments"}
            </button>
          </div>
        </div>
      )}

      {assessments && (
        <pre style={{ marginTop: 12, background: "#111", color: "#fff", padding: 12, overflow: "auto" }}>
          {JSON.stringify(assessments, null, 2)}
        </pre>
      )}
    </div>
  );
}
