// frontend/src/components/ParcelAiInsightsCard.tsx
import { useEffect, useState } from "react";
import {
  getParcelAiInsights,
  ParcelAiInsightDto,
} from "../api/client";

type Props = {
  parcelId: string;
  parcelNumber?: string;
};

export function ParcelAiInsightsCard({ parcelId, parcelNumber }: Props) {
  const [insight, setInsight] = useState<ParcelAiInsightDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!parcelId) return;

    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await getParcelAiInsights(parcelId);
        if (!cancelled) {
          setInsight(data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message ?? "Failed to load AI insights.");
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
  }, [parcelId]);

  return (
    <section
      style={{
        marginTop: "1.5rem",
        padding: "1rem 1.25rem",
        borderRadius: 8,
        border: "1px solid #e0e0e0",
        background: "#fafafa",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: "0.5rem",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "1.05rem" }}>AI Insights</h2>
          {parcelNumber && (
            <div style={{ fontSize: "0.85rem", color: "#666" }}>
              Parcel {parcelNumber}
            </div>
          )}
        </div>

        {insight && (
          <span
            style={{
              padding: "0.15rem 0.6rem",
              borderRadius: 999,
              fontSize: "0.8rem",
              fontWeight: 600,
              border: "1px solid #ccc",
              background: riskBandColor(insight.riskBand).background,
              color: riskBandColor(insight.riskBand).color,
            }}
          >
            Risk: {insight.riskBand}
          </span>
        )}
      </header>

      {loading && (
        <p style={{ fontSize: "0.9rem", color: "#666", margin: 0 }}>
          Generating insights with AI…
        </p>
      )}

      {error && (
        <p style={{ fontSize: "0.9rem", color: "#c62828", margin: 0 }}>
          {error}
        </p>
      )}

      {!loading && !error && insight && (
        <>
          <p style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}>
            {insight.summary}
          </p>

          {insight.topFactors?.length > 0 && (
            <div style={{ marginTop: "0.75rem" }}>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                }}
              >
                Key factors
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.1rem",
                  fontSize: "0.88rem",
                }}
              >
                {insight.topFactors.map((f, idx) => (
                  <li key={idx}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          {insight.suggestedActions?.length > 0 && (
            <div style={{ marginTop: "0.75rem" }}>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                }}
              >
                Suggested follow up
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: "1.1rem",
                  fontSize: "0.88rem",
                }}
              >
                {insight.suggestedActions.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          <div
            style={{
              marginTop: "0.75rem",
              fontSize: "0.75rem",
              color: "#888",
            }}
          >
            Generated at{" "}
            {new Date(insight.generatedAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </div>
        </>
      )}

      {!loading && !error && !insight && (
        <p style={{ fontSize: "0.9rem", color: "#666", margin: 0 }}>
          No AI insights are available for this parcel yet.
        </p>
      )}
    </section>
  );
}

// Simple helper to give different chip colors per risk band
function riskBandColor(band: string) {
  const b = band.toLowerCase();
  if (b.includes("high")) {
    return { background: "#ffebee", color: "#c62828" };
  }
  if (b.includes("medium")) {
    return { background: "#fff8e1", color: "#ef6c00" };
  }
  return { background: "#e8f5e9", color: "#2e7d32" }; // default to Low
}
