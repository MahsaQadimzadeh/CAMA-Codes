// frontend/src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { App } from "./App";
import { ParcelLookupPage } from "./pages/ParcelLookupPage";
import { ParcelAssessmentLookupPage } from "./pages/ParcelAssessmentLookupPage";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />

        {/* Optional direct routes (still usable) */}
        <Route path="/lookup" element={<ParcelLookupPage />} />
        <Route path="/assessment-lookup" element={<ParcelAssessmentLookupPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
