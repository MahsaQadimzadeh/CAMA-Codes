// frontend/src/App.tsx
import { Link, Route, Routes, Navigate } from "react-router-dom";
import { ParcelLookupPage } from "./pages/ParcelLookupPage";
import { ParcelAssessmentLookupPage } from "./pages/ParcelAssessmentLookupPage";

export function App() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0b0b0b, #111)",
        color: "#fff",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "2rem 1.25rem" }}>
        <h1 style={{ fontSize: 44, margin: 0, letterSpacing: 0.2 }}>
          CAMA Parcel Tools
        </h1>
        <p style={{ marginTop: 10, color: "#cfcfcf" }}>
          Look up parcels and see assessments using the API endpoints exposed in Swagger.
        </p>

        {/* Simple nav */}
        <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link
            to="/"
            style={{
              padding: "0.5rem 0.85rem",
              borderRadius: 10,
              border: "1px solid #2a2a2a",
              background: "#151515",
              color: "#fff",
              textDecoration: "none",
              fontWeight: 800,
            }}
          >
            Parcel Search
          </Link>

          <Link
            to="/assessment-lookup"
            style={{
              padding: "0.5rem 0.85rem",
              borderRadius: 10,
              border: "1px solid #2a2a2a",
              background: "#151515",
              color: "#fff",
              textDecoration: "none",
              fontWeight: 800,
            }}
          >
            Assessment Lookup
          </Link>
        </div>

        <div style={{ marginTop: 22 }}>
          {/* Nested routes so the navbar stays visible */}
          <Routes>
            <Route path="/" element={<ParcelLookupPage />} />
            <Route path="/assessment-lookup" element={<ParcelAssessmentLookupPage />} />

            {/* Keep these for compatibility if you used them elsewhere */}
            <Route path="/lookup" element={<Navigate to="/" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
