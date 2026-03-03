import React from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { LatLngExpression } from "leaflet";

export type ParcelForMap = {
  id: string;
  parcelNumber: string;
  siteAddress: string;
  latitude: number | null;
  longitude: number | null;
};

type Props = {
  parcels: ParcelForMap[];
};

export const MapView: React.FC<Props> = ({ parcels }) => {
  const validParcels = parcels.filter(
    (p) => p.latitude != null && p.longitude != null
  );

  const defaultCenter: LatLngExpression =
    validParcels.length > 0
      ? [validParcels[0].latitude as number, validParcels[0].longitude as number]
      : [39.95, -75.16]; // Example: Philly

  return (
    <div style={{ height: "400px", width: "100%", marginTop: "1rem" }}>
      <MapContainer center={defaultCenter} zoom={13} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validParcels.map((p) => (
          <Marker
            key={p.id}
            position={[p.latitude as number, p.longitude as number]}
          >
            <Popup>
              <strong>{p.parcelNumber}</strong>
              <br />
              {p.siteAddress}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};
