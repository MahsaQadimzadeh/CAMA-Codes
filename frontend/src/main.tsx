import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";  // <-- corrected default import
import { ParcelLookupPage } from "./pages/ParcelLookupPage";
// import { ParcelDetailPage } from "./pages/ParcelDetailPage"; // when you create it

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/lookup" element={<ParcelLookupPage />} />
        {/* <Route path="/parcels/:id" element={<ParcelDetailPage />} /> */}
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
