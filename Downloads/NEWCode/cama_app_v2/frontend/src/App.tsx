// frontend/src/App.tsx
import React, { useMemo } from "react";
import { Outlet, NavLink } from "react-router-dom";

export function App() {
  const styles = useMemo(() => {
    const page: React.CSSProperties = {
      minHeight: "100vh",
      background: "#0a0a0a",
      color: "#fff",
      padding: "34px 28px"
    };

    const card: React.CSSProperties = {
      border: "1px solid #222",
      borderRadius: 14,
      background: "#0f0f0f",
      padding: 18
    };

    const navBtn = (active: boolean): React.CSSProperties => ({
      padding: "0.5rem 0.85rem",
      borderRadius: 10,
      border: "1px solid #2a2a2a",
      background: active ? "#ffffff" : "#151515",
      color: active ? "#000" : "#fff",
      fontWeight: 800,
      textDecoration: "none",
      display: "inline-block"
    });

    return { page, card, navBtn };
  }, []);

  return (
    <div style={styles.page}>
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <h1 style={{ margin: 0, fontSize: 46, letterSpacing: 0.3 }}>
          CAMA Parcel Tools
        </h1>
        <div style={{ marginTop: 10, color: "#c9c9c9" }}>
          Look up parcels and view assessments and sales through the API exposed in Swagger.
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
          <NavLink to="/parcel-search" style={({ isActive }) => styles.navBtn(isActive)}>
            Parcel Search
          </NavLink>
          <NavLink to="/assessment-lookup" style={({ isActive }) => styles.navBtn(isActive)}>
            Assessment Lookup
          </NavLink>
          <NavLink to="/sales-lookup" style={({ isActive }) => styles.navBtn(isActive)}>
            Sales Lookup
          </NavLink>
          
          <NavLink to="/jurisdiction-lookup" style={({ isActive }) => styles.navBtn(isActive)}>
          Jurisdiction Lookup
          </NavLink>

        </div>

        <div style={{ marginTop: 18 }}>
          <div style={styles.card}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
//////////////////////////////////////////////////////////////



// // frontend/src/App.tsx
// import { Outlet, NavLink } from "react-router-dom";
// import { useMemo } from "react";

// export function App() {
//   const styles = useMemo(() => {
//     const page: React.CSSProperties = {
//       minHeight: "100vh",
//       background: "#0a0a0a",
//       color: "#fff",
//       padding: "34px 28px",
//     };

//     const card: React.CSSProperties = {
//       border: "1px solid #222",
//       borderRadius: 14,
//       background: "#0f0f0f",
//       padding: 18,
//     };

//     const navBtn = (active: boolean): React.CSSProperties => ({
//       padding: "0.5rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: active ? "#ffffff" : "#151515",
//       color: active ? "#000" : "#fff",
//       fontWeight: 800,
//       textDecoration: "none",
//       display: "inline-block",
//     });

//     return { page, card, navBtn };
//   }, []);

//   return (
//     <div style={styles.page}>
//       <div style={{ maxWidth: 980, margin: "0 auto" }}>
//         <h1 style={{ margin: 0, fontSize: 46, letterSpacing: 0.3 }}>
//           CAMA Parcel Tools
//         </h1>

//         <div style={{ marginTop: 10, color: "#c9c9c9" }}>
//           Look up parcels and view assessments and sales through the API exposed in Swagger.
//         </div>

//         <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
//           <NavLink to="/parcel-search" style={({ isActive }) => styles.navBtn(isActive)}>
//             Parcel Search
//           </NavLink>

//           <NavLink to="/assessment-lookup" style={({ isActive }) => styles.navBtn(isActive)}>
//             Assessment Lookup
//           </NavLink>

//           <NavLink to="/sales-lookup" style={({ isActive }) => styles.navBtn(isActive)}>
//             Sales Lookup
//           </NavLink>
//         </div>

//         <div style={{ marginTop: 18 }}>
//           <div style={styles.card}>
//             <Outlet />
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }



//////////////////////////////////////////
// import { Outlet, NavLink } from "react-router-dom";
// import { useMemo } from "react";

// export function App() {
//   const styles = useMemo(() => {
//     const page: React.CSSProperties = {
//       minHeight: "100vh",
//       background: "#0a0a0a",
//       color: "#fff",
//       padding: "34px 28px"
//     };

//     const card: React.CSSProperties = {
//       border: "1px solid #222",
//       borderRadius: 14,
//       background: "#0f0f0f",
//       padding: 18
//     };

//     const navBtn = (active: boolean): React.CSSProperties => ({
//       padding: "0.5rem 0.85rem",
//       borderRadius: 10,
//       border: "1px solid #2a2a2a",
//       background: active ? "#ffffff" : "#151515",
//       color: active ? "#000" : "#fff",
//       fontWeight: 800,
//       textDecoration: "none",
//       display: "inline-block"
//     });

//     return { page, card, navBtn };
//   }, []);

//   return (
//     <div style={styles.page}>
//       <div style={{ maxWidth: 980, margin: "0 auto" }}>
//         <h1 style={{ margin: 0, fontSize: 46, letterSpacing: 0.3 }}>CAMA Parcel Tools</h1>
//         <div style={{ marginTop: 10, color: "#c9c9c9" }}>
//           Look up parcels and see assessments using the API endpoints exposed in Swagger.
//         </div>

//         <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
//           <NavLink to="/parcel-search" style={({ isActive }) => styles.navBtn(isActive)}>
//             Parcel Search
//           </NavLink>
//           <NavLink to="/assessment-lookup" style={({ isActive }) => styles.navBtn(isActive)}>
//             Assessment Lookup
//           </NavLink>
//         </div>

//         <div style={{ marginTop: 18 }}>
//           <div style={styles.card}>
//             <Outlet />
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
