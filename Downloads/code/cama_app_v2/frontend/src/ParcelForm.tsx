// frontend/src/ParcelForm.tsx
import React, { useEffect, useState } from "react";
import {
  createParcel,
  getParcel,
  updateParcel,
  CreateOrUpdateParcelDto,
} from "./api/client";

type Props = {
  parcelId: string | null;
  onClose: () => void;
  onSaved: () => void;
};

export const ParcelForm: React.FC<Props> = ({
  parcelId,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(parcelId);

  const [form, setForm] = useState<CreateOrUpdateParcelDto>({
    parcelNumber: "",
    siteAddress: "",
    landAreaSqFt: 0,
    latitude: null,
    longitude: null,
    ownerId: undefined,
    jurisdictionId: undefined,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!parcelId) return;
    setLoading(true);
    getParcel(parcelId)
      .then((p) => {
        setForm({
          parcelNumber: p.parcelNumber,
          siteAddress: p.siteAddress,
          landAreaSqFt: p.landAreaSqFt,
          latitude: p.latitude,
          longitude: p.longitude,
          ownerId: p.ownerId ?? undefined,
          jurisdictionId: p.jurisdictionId ?? undefined,
        });
      })
      .catch((err) => setError(err.message ?? "Failed to load parcel"))
      .finally(() => setLoading(false));
  }, [parcelId]);

  const handleChange =
    (field: keyof CreateOrUpdateParcelDto) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (field === "landAreaSqFt") {
        setForm((f) => ({ ...f, landAreaSqFt: Number(value) || 0 }));
      } else if (field === "latitude" || field === "longitude") {
        setForm((f) => ({
          ...f,
          [field]: value === "" ? null : Number(value),
        }));
      } else {
        setForm((f) => ({ ...f, [field]: value }));
      }
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isEdit && parcelId) {
        await updateParcel(parcelId, form);
      } else {
        await createParcel(form);
      }
      await onSaved();
    } catch (err: any) {
      setError(err.message ?? "Failed to save");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlayStyle}>
      <div style={dialogStyle}>
        <h2>{isEdit ? "Edit parcel" : "New parcel"}</h2>

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>
            Parcel number
            <input
              value={form.parcelNumber}
              onChange={handleChange("parcelNumber")}
              required
            />
          </label>

          <label style={labelStyle}>
            Site address
            <input
              value={form.siteAddress}
              onChange={handleChange("siteAddress")}
              required
            />
          </label>

          <label style={labelStyle}>
            Land area (sq ft)
            <input
              type="number"
              value={form.landAreaSqFt}
              onChange={handleChange("landAreaSqFt")}
              min={0}
            />
          </label>

          <label style={labelStyle}>
            Latitude
            <input
              type="number"
              value={form.latitude ?? ""}
              onChange={handleChange("latitude")}
              step="0.000001"
            />
          </label>

          <label style={labelStyle}>
            Longitude
            <input
              type="number"
              value={form.longitude ?? ""}
              onChange={handleChange("longitude")}
              step="0.000001"
            />
          </label>

          {error && <div style={{ color: "red" }}>{error}</div>}

          <div style={{ marginTop: "1rem", textAlign: "right" }}>
            <button type="button" onClick={onClose} style={{ marginRight: 8 }}>
              Cancel
            </button>
            <button type="submit" disabled={loading}>
              {loading ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.3)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
};

const dialogStyle: React.CSSProperties = {
  background: "white",
  padding: "1.5rem",
  borderRadius: 8,
  width: 400,
  maxWidth: "90vw",
};

const labelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  marginBottom: "0.5rem",
};
