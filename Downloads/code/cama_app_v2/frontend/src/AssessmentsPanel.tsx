// frontend/src/AssessmentsPanel.tsx
import React, { useEffect, useState } from "react";
import {
  AssessmentDto,
  CreateOrUpdateAssessmentDto,
  getAssessments,
  createAssessment,
  deleteAssessment,
} from "./api/client";

type Props = {
  parcelId: string;
};

export const AssessmentsPanel: React.FC<Props> = ({ parcelId }) => {
  const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<CreateOrUpdateAssessmentDto>({
    taxYear: new Date().getFullYear(),
    landValue: 0,
    buildingValue: 0,
    effectiveDate: new Date().toISOString().slice(0, 10),
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAssessments(parcelId);
      setAssessments(data);
    } catch (err: any) {
      setError(err.message ?? "Failed to load assessments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, [parcelId]);

  const handleChange =
    (field: keyof CreateOrUpdateAssessmentDto) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (field === "taxYear") {
        setForm((f) => ({ ...f, taxYear: Number(value) || 0 }));
      } else if (field === "landValue" || field === "buildingValue") {
        setForm((f) => ({ ...f, [field]: Number(value) || 0 }));
      } else {
        setForm((f) => ({ ...f, [field]: value }));
      }
    };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAssessment(parcelId, form);
      await load();
    } catch (err: any) {
      alert(`Failed to create assessment: ${err.message ?? err}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this assessment?")) return;
    try {
      await deleteAssessment(id);
      await load();
    } catch (err: any) {
      alert(`Failed to delete assessment: ${err.message ?? err}`);
    }
  };

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: 8,
        padding: "1rem",
      }}
    >
      <h3>Assessments</h3>

      {loading && <p>Loading…</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {assessments.length > 0 ? (
        <table
          style={{
            borderCollapse: "collapse",
            width: "100%",
            marginBottom: "1rem",
          }}
        >
          <thead>
            <tr>
              <th style={thStyle}>Year</th>
              <th style={thStyle}>Land</th>
              <th style={thStyle}>Building</th>
              <th style={thStyle}>Total</th>
              <th style={thStyle}>Effective</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {assessments.map((a) => (
              <tr key={a.id}>
                <td style={tdStyle}>{a.taxYear}</td>
                <td style={tdStyle}>{a.landValue.toLocaleString()}</td>
                <td style={tdStyle}>{a.buildingValue.toLocaleString()}</td>
                <td style={tdStyle}>{a.totalValue.toLocaleString()}</td>
                <td style={tdStyle}>
                  {a.effectiveDate.slice(0, 10)}
                </td>
                <td style={tdStyle}>
                  <button
                    onClick={() => handleDelete(a.id)}
                    style={{ color: "red" }}
                  >
                    Delete
                  </button>
                  {/* You can later add an Edit flow that reuses the same form */}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        !loading && <p>No assessments yet.</p>
      )}

      <form onSubmit={handleAdd}>
        <h4>Add assessment</h4>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label>
            Year
            <input
              type="number"
              value={form.taxYear}
              onChange={handleChange("taxYear")}
              style={{ width: 80 }}
            />
          </label>
          <label>
            Land
            <input
              type="number"
              value={form.landValue}
              onChange={handleChange("landValue")}
            />
          </label>
          <label>
            Building
            <input
              type="number"
              value={form.buildingValue}
              onChange={handleChange("buildingValue")}
            />
          </label>
          <label>
            Effective
            <input
              type="date"
              value={form.effectiveDate}
              onChange={handleChange("effectiveDate")}
            />
          </label>
          <button type="submit">Add</button>
        </div>
      </form>
    </div>
  );
};

const thStyle: React.CSSProperties = {
  borderBottom: "1px solid #ccc",
  textAlign: "left",
  padding: "0.25rem 0.5rem",
};

const tdStyle: React.CSSProperties = {
  padding: "0.25rem 0.5rem",
  borderBottom: "1px solid #eee",
};
