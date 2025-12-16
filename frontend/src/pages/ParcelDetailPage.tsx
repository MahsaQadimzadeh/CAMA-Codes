// frontend/src/pages/ParcelDetailPage.tsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getParcel,
  ParcelDetailWithRelations,
  AssessmentDto,
  SaleDto,
} from "../api/client";
import { MapView, ParcelForMap } from "../MapView";
import { ParcelAiInsightsCard } from "../components/ParcelAiInsightsCard";

export function ParcelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ParcelDetailWithRelations | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const parcel = await getParcel(id);
        if (!cancelled) {
          setData(parcel);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message ?? "Could not load parcel.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!id) return <p>Missing parcel id.</p>;
  if (loading && !data) return <p>Loading parcel…</p>;
  if (error && !data) return <p style={{ color: "red" }}>Error: {error}</p>;
  if (!data) return null;

  const parcelForMap: ParcelForMap[] =
    data.latitude != null && data.longitude != null
      ? [
          {
            id: data.id,
            parcelNumber: data.parcelNumber,
            siteAddress: data.siteAddress,
            latitude: data.latitude,
            longitude: data.longitude,
          },
        ]
      : [];

  const assessments: AssessmentDto[] = data.assessments ?? [];
  const sales: SaleDto[] = data.sales ?? [];

  return (
    <div
      style={{
        maxWidth: 1000,
        margin: "1.5rem auto",
        fontFamily: "system-ui",
      }}
    >
      <Link to="/">&larr; Back to search</Link>

      <h1 style={{ marginTop: "0.75rem" }}>Parcel {data.parcelNumber}</h1>
      <p>
        <strong>Address: </strong>
        {data.siteAddress}
      </p>
      <p>
        <strong>Owner: </strong>
        {data.ownerName ?? "-"}
      </p>
      <p>
        <strong>Jurisdiction: </strong>
        {data.jurisdictionName ?? "-"}
      </p>

      {/* AI Insights panel */}
      <ParcelAiInsightsCard parcelId={data.id} parcelNumber={data.parcelNumber} />

      {parcelForMap.length > 0 && (
        <>
          <h2 style={{ marginTop: "1.5rem" }}>Location</h2>
          <MapView parcels={parcelForMap} />
        </>
      )}

      <h2 style={{ marginTop: "1.5rem" }}>Assessments</h2>
      {assessments.length === 0 ? (
        <p style={{ color: "#666" }}>No assessments recorded for this parcel.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
                Year
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ddd" }}>
                Land
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ddd" }}>
                Building
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ddd" }}>
                Total
              </th>
              <th style={{ textAlign: "center", borderBottom: "1px solid #ddd" }}>
                Risk band
              </th>
            </tr>
          </thead>
          <tbody>
            {assessments.map((a) => {
              const total =
                a.assessedValue ??
                a.totalValue ??
                (a.landValue != null && a.buildingValue != null
                  ? a.landValue + a.buildingValue
                  : null);

              return (
                <tr key={a.id}>
                  <td>{a.taxYear}</td>
                  <td style={{ textAlign: "right" }}>
                    {a.landValue != null
                      ? `$${a.landValue.toLocaleString()}`
                      : "-"}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {a.buildingValue != null
                      ? `$${a.buildingValue.toLocaleString()}`
                      : "-"}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {total != null ? `$${total.toLocaleString()}` : "-"}
                  </td>
                  <td style={{ textAlign: "center" }}>{a.riskBand ?? "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <h2 style={{ marginTop: "1.5rem" }}>Sales</h2>
      {sales.length === 0 ? (
        <p style={{ color: "#666" }}>No sales recorded for this parcel.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
                Date
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ddd" }}>
                Price
              </th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ddd" }}>
                Sales ratio
              </th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id}>
                <td>{s.saleDate}</td>
                <td style={{ textAlign: "right" }}>
                  {s.salePrice != null
                    ? `$${s.salePrice.toLocaleString()}`
                    : "-"}
                </td>
                <td style={{ textAlign: "right" }}>
                  {s.salesRatio != null ? s.salesRatio.toFixed(2) : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
