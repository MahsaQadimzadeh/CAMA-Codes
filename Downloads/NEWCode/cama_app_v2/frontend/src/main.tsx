
// frontend/src/main.tsx
import "@arcgis/core/assets/esri/themes/dark/main.css";

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { App } from "./App";
import { ParcelLookupPage } from "./pages/ParcelLookupPage";
import ParcelAssessmentLookupPage from "./pages/ParcelAssessmentLookupPage";
import SalesLookupPage from "./pages/SalesLookupPage";
import JurisdictionLookupPage from "./pages/JurisdictionLookupPage";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />}>
          <Route index element={<Navigate to="/parcel-search" replace />} />
          <Route path="parcel-search" element={<ParcelLookupPage />} />
          <Route path="assessment-lookup" element={<ParcelAssessmentLookupPage />} />
          <Route path="sales-lookup" element={<SalesLookupPage />} />
          <Route path="jurisdiction-lookup" element={<JurisdictionLookupPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);

/////////////////////////////////////////
// // frontend/src/main.tsx
// import React from "react";
// import ReactDOM from "react-dom/client";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// import { App } from "./App";
// import { ParcelLookupPage } from "./pages/ParcelLookupPage";
// import ParcelAssessmentLookupPage from "./pages/ParcelAssessmentLookupPage";
// import SalesLookupPage from "./pages/SalesLookupPage";
// import JurisdictionLookupPage from "./pages/JurisdictionLookupPage";

// ReactDOM.createRoot(document.getElementById("root")!).render(
//   <React.StrictMode>
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<App />}>
//           <Route index element={<Navigate to="/parcel-search" replace />} />
//           <Route path="parcel-search" element={<ParcelLookupPage />} />
//           <Route path="assessment-lookup" element={<ParcelAssessmentLookupPage />} />
//           <Route path="sales-lookup" element={<SalesLookupPage />} />
//           <Route path="jurisdiction-lookup" element={<JurisdictionLookupPage />} />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   </React.StrictMode>
// );



////////////////////////////////////////////

// // frontend/src/main.tsx
// import React from "react";
// import ReactDOM from "react-dom/client";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// import { App } from "./App";
// import { ParcelLookupPage } from "./pages/ParcelLookupPage";
// import ParcelAssessmentLookupPage from "./pages/ParcelAssessmentLookupPage";
// import SalesLookupPage from "./pages/SalesLookupPage";

// ReactDOM.createRoot(document.getElementById("root")!).render(
//   <React.StrictMode>
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<App />}>
//           <Route index element={<Navigate to="/parcel-search" replace />} />
//           <Route path="parcel-search" element={<ParcelLookupPage />} />
//           <Route path="assessment-lookup" element={<ParcelAssessmentLookupPage />} />
//           <Route path="sales-lookup" element={<SalesLookupPage />} />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   </React.StrictMode>
// );



////////////////////////////////////////////////////////
// // frontend/src/main.tsx
// import React from "react";
// import ReactDOM from "react-dom/client";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// import { App } from "./App";
// import { ParcelLookupPage } from "./pages/ParcelLookupPage";
// import ParcelAssessmentLookupPage from "./pages/ParcelAssessmentLookupPage";
// import { SalesLookupPage } from "./pages/SalesLookupPage";

// ReactDOM.createRoot(document.getElementById("root")!).render(
//   <React.StrictMode>
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<App />}>
//           <Route index element={<Navigate to="/parcel-search" replace />} />
//           <Route path="parcel-search" element={<ParcelLookupPage />} />
//           <Route path="assessment-lookup" element={<ParcelAssessmentLookupPage />} />
//           <Route path="sales-lookup" element={<SalesLookupPage />} />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   </React.StrictMode>
// );



///////////////////////////////////////////////
// import React from "react";
// import ReactDOM from "react-dom/client";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// import { App } from "./App";
// import { ParcelLookupPage } from "./pages/ParcelLookupPage";
// import ParcelAssessmentLookupPage from "./pages/ParcelAssessmentLookupPage";

// ReactDOM.createRoot(document.getElementById("root")!).render(
//   <React.StrictMode>
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<App />}>
//           <Route index element={<Navigate to="/parcel-search" replace />} />
//           <Route path="parcel-search" element={<ParcelLookupPage />} />
//           <Route path="assessment-lookup" element={<ParcelAssessmentLookupPage />} />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   </React.StrictMode>
// );


////////////////////////////////////////////////////////////////////

// import React from "react";
// import ReactDOM from "react-dom/client";
// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// import { App } from "./App";
// import { ParcelLookupPage } from "./pages/ParcelLookupPage";
// import { ParcelAssessmentLookupPage } from "./pages/ParcelAssessmentLookupPage";

// ReactDOM.createRoot(document.getElementById("root")!).render(
//   <React.StrictMode>
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<App />}>
//           <Route index element={<Navigate to="/parcel-search" replace />} />
//           <Route path="parcel-search" element={<ParcelLookupPage />} />
//           <Route
//             path="assessment-lookup"
//             element={<ParcelAssessmentLookupPage />}
//           />
//         </Route>
//       </Routes>
//     </BrowserRouter>
//   </React.StrictMode>
// );
