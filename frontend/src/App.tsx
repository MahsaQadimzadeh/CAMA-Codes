import React, { useState } from "react";
import { MapView, ParcelForMap } from "./MapView";
import { ParcelLookupPage } from "./pages/ParcelLookupPage";

type Parcel = {
  id: string;
  parcelNumber: string;
  siteAddress: string;
  landAreaSqFt: number;
  latitude: number | null;
  longitude: number | null;
  owner?: { name: string };
  jurisdiction?: { name: string };
};

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5100";

const App: React.FC = () => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = new URL("/api/parcels", API_BASE);
      if (query.trim()) {
        url.searchParams.set("query", query.trim());
      }
      const res = await fetch(url.toString());
      if (!res.ok) {
        throw new Error(`API error ${res.status}`);
      }
      const data: Parcel[] = await res.json();
      setParcels(data);
    } catch (err: any) {
      setError(err.message ?? "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const parcelsForMap: ParcelForMap[] = parcels.map((p) => ({
    id: p.id,
    parcelNumber: p.parcelNumber,
    siteAddress: p.siteAddress,
    latitude: p.latitude,
    longitude: p.longitude,
  }));

  return (
    <div
      style={{
        fontFamily: "system-ui, sans-serif",
        padding: "1.5rem",
        maxWidth: 1000,
        margin: "0 auto",
      }}
    >
      {/* Top section: assessment lookup */}
      <h1>CAMA Parcel Tools</h1>
      <p style={{ marginBottom: "1.5rem" }}>
        Look up a parcel&apos;s assessment details, then explore parcels on the map.
      </p>

      <section style={{ marginBottom: "2rem" }}>
        <h2 style={{ marginBottom: "0.5rem" }}>Parcel Assessment Lookup</h2>
        <ParcelLookupPage />
      </section>

      <hr style={{ margin: "2rem 0" }} />

      {/* Parcel search + table + map */}
      <section>
        <h2>CAMA Parcel Viewer (GIS + Sales)</h2>
        <p>
          Search by parcel number or site address. View results as a table and on
          the map (if latitude/longitude are available).
        </p>

        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <input
            style={{ flex: 1, padding: "0.5rem" }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="123-456-789 or 123 Main St"
          />
          <button onClick={search} disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        {error && <div style={{ color: "red" }}>Error: {error}</div>}

        {parcels.length > 0 && (
          <>
            <table style={{ borderCollapse: "collapse", width: "100%" }}>
              <thead>
                <tr>
                  <th
                    style={{
                      borderBottom: "1px solid #ccc",
                      textAlign: "left",
                    }}
                  >
                    Parcel
                  </th>
                  <th
                    style={{
                      borderBottom: "1px solid #ccc",
                      textAlign: "left",
                    }}
                  >
                    Address
                  </th>
                  <th
                    style={{
                      borderBottom: "1px solid #ccc",
                      textAlign: "left",
                    }}
                  >
                    Owner
                  </th>
                  <th
                    style={{
                      borderBottom: "1px solid #ccc",
                      textAlign: "left",
                    }}
                  >
                    Jurisdiction
                  </th>
                </tr>
              </thead>
              <tbody>
                {parcels.map((p) => (
                  <tr key={p.id}>
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {p.parcelNumber}
                    </td>
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {p.siteAddress}
                    </td>
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {p.owner?.name ?? "-"}
                    </td>
                    <td style={{ padding: "0.25rem 0.5rem" }}>
                      {p.jurisdiction?.name ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <MapView parcels={parcelsForMap} />
          </>
        )}

        {!loading && parcels.length === 0 && !error && (
          <p style={{ color: "#666" }}>No parcels loaded yet. Try a search.</p>
        )}
      </section>
    </div>
  );
};

export default App;


//////////////////////////////////////////////////////////////////////
// import React, { useState } from "react";
// import { MapView, ParcelForMap } from "./MapView";
// import { ParcelLookupPage } from "./pages/ParcelLookupPage";

// type Parcel = {
//   id: string;
//   parcelNumber: string;
//   siteAddress: string;
//   landAreaSqFt: number;
//   latitude: number | null;
//   longitude: number | null;
//   owner?: { name: string };
//   jurisdiction?: { name: string };
// };

// const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5100";

// export const App: React.FC = () => {
//   const [query, setQuery] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [parcels, setParcels] = useState<Parcel[]>([]);
//   const [error, setError] = useState<string | null>(null);

//   const search = async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const url = new URL("/api/parcels", API_BASE);
//       if (query.trim()) {
//         url.searchParams.set("query", query.trim());
//       }
//       const res = await fetch(url.toString());
//       if (!res.ok) {
//         throw new Error(`API error ${res.status}`);
//       }
//       const data: Parcel[] = await res.json();
//       setParcels(data);
//     } catch (err: any) {
//       setError(err.message ?? "Unknown error");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const parcelsForMap: ParcelForMap[] = parcels.map((p) => ({
//     id: p.id,
//     parcelNumber: p.parcelNumber,
//     siteAddress: p.siteAddress,
//     latitude: p.latitude,
//     longitude: p.longitude,
//   }));

//   return (
//     <div
//       style={{
//         fontFamily: "system-ui, sans-serif",
//         padding: "1.5rem",
//         maxWidth: 1000,
//         margin: "0 auto",
//       }}
//     >
//       {/* Top section: assessment lookup (uses client.ts + PropertyAssessment.cs) */}
//       <h1>CAMA Parcel Tools</h1>
//       <p style={{ marginBottom: "1.5rem" }}>
//         Look up a parcel&apos;s assessment details, then explore parcels on the map.
//       </p>

//       <section style={{ marginBottom: "2rem" }}>
//         <h2 style={{ marginBottom: "0.5rem" }}>Parcel Assessment Lookup</h2>
//         <ParcelLookupPage />
//       </section>

//       <hr style={{ margin: "2rem 0" }} />

//       {/* Existing section: parcel search + table + map */}
//       <section>
//         <h2>CAMA Parcel Viewer (GIS + Sales)</h2>
//         <p>
//           Search by parcel number or site address. View results as a table and on
//           the map (if latitude/longitude are available).
//         </p>

//         <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
//           <input
//             style={{ flex: 1, padding: "0.5rem" }}
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             placeholder="123-456-789 or 123 Main St"
//           />
//           <button onClick={search} disabled={loading}>
//             {loading ? "Searching..." : "Search"}
//           </button>
//         </div>

//         {error && <div style={{ color: "red" }}>Error: {error}</div>}

//         {parcels.length > 0 && (
//           <>
//             <table style={{ borderCollapse: "collapse", width: "100%" }}>
//               <thead>
//                 <tr>
//                   <th
//                     style={{
//                       borderBottom: "1px solid #ccc",
//                       textAlign: "left",
//                     }}
//                   >
//                     Parcel
//                   </th>
//                   <th
//                     style={{
//                       borderBottom: "1px solid #ccc",
//                       textAlign: "left",
//                     }}
//                   >
//                     Address
//                   </th>
//                   <th
//                     style={{
//                       borderBottom: "1px solid #ccc",
//                       textAlign: "left",
//                     }}
//                   >
//                     Owner
//                   </th>
//                   <th
//                     style={{
//                       borderBottom: "1px solid #ccc",
//                       textAlign: "left",
//                     }}
//                   >
//                     Jurisdiction
//                   </th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {parcels.map((p) => (
//                   <tr key={p.id}>
//                     <td style={{ padding: "0.25rem 0.5rem" }}>
//                       {p.parcelNumber}
//                     </td>
//                     <td style={{ padding: "0.25rem 0.5rem" }}>
//                       {p.siteAddress}
//                     </td>
//                     <td style={{ padding: "0.25rem 0.5rem" }}>
//                       {p.owner?.name ?? "-"}
//                     </td>
//                     <td style={{ padding: "0.25rem 0.5rem" }}>
//                       {p.jurisdiction?.name ?? "-"}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>

//             <MapView parcels={parcelsForMap} />
//           </>
//         )}

//         {!loading && parcels.length === 0 && !error && (
//           <p style={{ color: "#666" }}>No parcels loaded yet. Try a search.</p>
//         )}
//       </section>
//     </div>
//   );
// };
