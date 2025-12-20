// frontend/src/api/client.ts

export const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5100";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `API ${res.status}: ${res.statusText}${text ? ` - ${text}` : ""}`
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/* ---------- DTO-aligned types ---------- */

export type AssessmentSnapshotDto = {
  taxYear: number;
  landValue: number;
  buildingValue: number;
  assessedValue: number;
  riskBand?: string | null;
};

export type ParcelSummaryDto = {
  id: string;
  parcelNumber: string;
  siteAddress: string;
  landAreaSqFt: number;
  latitude: number | null;
  longitude: number | null;
  ownerName?: string | null;
  jurisdictionName?: string | null;
  latestAssessment?: AssessmentSnapshotDto | null;
};

export type AssessmentDto = {
  id: string;
  taxYear: number;
  landValue: number;
  buildingValue: number;
  assessedValue: number;
  riskBand?: string | null;
};

export type SaleDto = {
  id: string;
  saleDate: string; // "YYYY-MM-DD"
  salePrice: number;
  salesRatio: number;
};

export type ParcelDetailDto = {
  id: string;
  parcelNumber: string;
  siteAddress: string;
  landAreaSqFt: number;
  latitude: number | null;
  longitude: number | null;
  ownerId?: string | null;
  ownerName?: string | null;
  jurisdictionId?: string | null;
  jurisdictionName?: string | null;
  assessments: AssessmentDto[];
  sales: SaleDto[];
};

/* ---------------- API calls ---------------- */

export function searchParcels(query: string) {
  const q = query.trim();
  const url = q ? `/api/parcels?query=${encodeURIComponent(q)}` : "/api/parcels";
  return request<ParcelSummaryDto[]>(url);
}

export function getParcel(id: string) {
  return request<ParcelDetailDto>(`/api/parcels/${id}`);
}

export function deleteParcel(id: string) {
  return request<void>(`/api/parcels/${id}`, { method: "DELETE" });
}

// ✅ Assessments endpoint (safe: no entity cycles)
// export function getAssessmentsByParcel(parcelId: string) {
//   return request<AssessmentDto[]>(`/api/assessments/byParcel/${parcelId}`);
// }

export async function getAssessmentsByParcel(parcelId: string) {
  return request<any[]>(`/api/assessments/byParcel/${parcelId}`);
}


//////////////////////////////////////////////////////////////////
// export const API_BASE =
//   import.meta.env.VITE_API_BASE ?? "http://localhost:5100";

// async function request<T>(
//   path: string,
//   options: RequestInit = {}
// ): Promise<T> {
//   const res = await fetch(`${API_BASE}${path}`, {
//     headers: {
//       "Content-Type": "application/json",
//       ...(options.headers || {}),
//     },
//     ...options,
//   });

//   if (!res.ok) {
//     const text = await res.text().catch(() => "");
//     throw new Error(
//       `API ${res.status}: ${res.statusText} ${text ? `- ${text}` : ""}`
//     );
//   }

//   if (res.status === 204) {
//     // No Content
//     return undefined as T;
//   }

//   return (await res.json()) as T;
// }

// /* ---------- Types that match the backend DTOs ---------- */

// export type ParcelSummaryDto = {
//   id: string;
//   parcelNumber: string;
//   siteAddress: string;
//   landAreaSqFt: number;
//   latitude: number | null;
//   longitude: number | null;
//   ownerName?: string | null;
//   jurisdictionName?: string | null;
// };

// export type ParcelDetailDto = {
//   id: string;
//   parcelNumber: string;
//   siteAddress: string;
//   landAreaSqFt: number;
//   latitude: number | null;
//   longitude: number | null;
//   ownerId?: string | null;
//   ownerName?: string | null;
//   jurisdictionId?: string | null;
//   jurisdictionName?: string | null;
// };

// export type CreateOrUpdateParcelDto = {
//   parcelNumber: string;
//   siteAddress: string;
//   landAreaSqFt: number;
//   latitude: number | null;
//   longitude: number | null;
//   ownerId?: string | null;
//   jurisdictionId?: string | null;
// };

// export type AssessmentDto = {
//   id: string;
//   parcelId: string;
//   taxYear: number;
//   landValue: number;
//   buildingValue: number;
//   totalValue?: number | null;     // optional, some APIs may compute this
//   assessedValue?: number | null;  // optional alias
//   effectiveDate: string;
//   createdAt: string;
//   riskBand?: string | null;
// };

// export type CreateOrUpdateAssessmentDto = {
//   taxYear: number;
//   landValue: number;
//   buildingValue: number;
//   effectiveDate: string;
// };

// /** Single sale for a parcel */
// export type SaleDto = {
//   id: string;
//   parcelId: string;
//   saleDate: string;          // ISO date string
//   salePrice: number;
//   salesRatio?: number | null;
// };

// /**
//  * What we *actually* expect from GET /api/parcels/{id} right now:
//  * base parcel detail + nested assessments and sales.
//  */
// export type ParcelDetailWithRelations = ParcelDetailDto & {
//   assessments?: AssessmentDto[];
//   sales?: SaleDto[];
// };

// /* ---------------- Parcel endpoints ---------------- */

// export function searchParcels(query: string) {
//   const q = query.trim();
//   const url = q
//     ? `/api/parcels?query=${encodeURIComponent(q)}`
//     : "/api/parcels";
//   return request<ParcelSummaryDto[]>(url);
// }

// export function getParcel(id: string) {
//   // Note: includes assessments + sales
//   return request<ParcelDetailWithRelations>(`/api/parcels/${id}`);
// }

// export function createParcel(body: CreateOrUpdateParcelDto) {
//   return request<ParcelDetailDto>(`/api/parcels`, {
//     method: "POST",
//     body: JSON.stringify(body),
//   });
// }

// export function updateParcel(id: string, body: CreateOrUpdateParcelDto) {
//   return request<void>(`/api/parcels/${id}`, {
//     method: "PUT",
//     body: JSON.stringify(body),
//   });
// }

// export function deleteParcel(id: string) {
//   return request<void>(`/api/parcels/${id}`, { method: "DELETE" });
// }

// /* ---------------- Assessment endpoints ---------------- */

// export function getAssessments(parcelId: string) {
//   return request<AssessmentDto[]>(`/api/parcels/${parcelId}/assessments`);
// }

// export function createAssessment(
//   parcelId: string,
//   body: CreateOrUpdateAssessmentDto
// ) {
//   return request<AssessmentDto>(`/api/parcels/${parcelId}/assessments`, {
//     method: "POST",
//     body: JSON.stringify(body),
//   });
// }

// export function updateAssessment(
//   id: string,
//   body: CreateOrUpdateAssessmentDto
// ) {
//   return request<void>(`/api/assessments/${id}`, {
//     method: "PUT",
//     body: JSON.stringify(body),
//   });
// }

// export function deleteAssessment(id: string) {
//   return request<void>(`/api/assessments/${id}`, { method: "DELETE" });
// }

// /* ---------------- AI insight endpoint ---------------- */

// export type ParcelAiInsightDto = {
//   parcelId: string;
//   riskBand: string;
//   explanation: string;
// };

// export function getParcelAiInsight(parcelId: string) {
//   return request<ParcelAiInsightDto>(`/api/parcels/${parcelId}/ai-insights`);
// }
