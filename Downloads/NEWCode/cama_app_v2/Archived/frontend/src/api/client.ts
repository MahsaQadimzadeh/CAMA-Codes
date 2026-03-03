

// frontend/src/api/client.ts

export const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5101";

type RequestOptions = RequestInit & {
  allow404?: boolean; // if true, return null on 404 instead of throwing
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { allow404, ...fetchOptions } = options;

  const res = await fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers: {
      ...(fetchOptions.headers || {}),
      // Only set Content-Type automatically when we actually have a body
      ...(fetchOptions.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  // If caller wants to treat 404 as "no data"
  if (res.status === 404 && allow404) {
    return null as unknown as T;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }

  if (res.status === 204) return undefined as T;

  // Some endpoints might return empty body with 200/201 (rare, but safe)
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await res.text().catch(() => "");
    return text as unknown as T;
  }

  return (await res.json()) as T;
}

/* ---------- DTO Types (match backend DTOs) ---------- */

export type AssessmentSnapshotDto = {
  taxYear: number;
  landValue: number;
  buildingValue: number;
  assessedValue: number;
  notes?: string | null;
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

export type ParcelDetailDto = {
  id: string;
  parcelNumber: string;
  siteAddress: string;
  landAreaSqFt: number;
  latitude: number | null;
  longitude: number | null;
  ownerId?: string | null;
  owner?: string | null;
  jurisdictionId?: string | null;
  jurisdiction?: string | null;
};

export type AssessmentDto = {
  id: string;
  taxYear: number;
  landValue: number;
  buildingValue: number;
  assessedValue: number;
  notes?: string | null;
  createdAt: string;
  marketValueEstimate?: number | null;
};

export type SaleDto = {
  id: string;
  saleDate: string; // "YYYY-MM-DD" (or ISO datetime depending on backend)
  salePrice: number;
  assessmentToSaleRatio: number;
};

export type OwnerDto = {
  id: string;
  name: string;
  mailingAddress?: string | null;
};

export type JurisdictionDto = {
  id: string;
  name: string;
  code?: string | null;
};

/* ---------------- API functions ---------------- */

export function searchParcels(query: string) {
  const q = query.trim();
  const url = q ? `/api/Parcels?query=${encodeURIComponent(q)}` : `/api/Parcels`;
  return request<ParcelSummaryDto[]>(url);
}

export function getParcel(id: string) {
  return request<ParcelDetailDto>(`/api/Parcels/${id}`);
}

// IMPORTANT: this endpoint expects a PARCEL GUID (id)
export async function getAssessmentsByParcel(parcelId: string) {
  // Treat 404 as "no assessments found" rather than a hard error
  const data = await request<AssessmentDto[] | null>(
    `/api/Assessments/byParcel/${parcelId}`,
    { allow404: true }
  );
  return data ?? [];
}

export async function getSalesByParcel(parcelId: string) {
  const data = await request<SaleDto[] | null>(
    `/api/Sales/by-parcel/${parcelId}`,
    { allow404: true }
  );
  return data ?? [];
}

export function getOwner(ownerId: string) {
  return request<OwnerDto>(`/api/Owners/${ownerId}`);
}

export function getJurisdiction(jurisdictionId: string) {
  return request<JurisdictionDto>(`/api/Jurisdictions/${jurisdictionId}`);
}

/* ---------------- Optional create helpers (handy later) ---------------- */

export function createOwner(body: { name: string; mailingAddress?: string | null }) {
  return request<OwnerDto>(`/api/Owners`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function createJurisdiction(body: { name: string; code?: string | null }) {
  return request<JurisdictionDto>(`/api/Jurisdictions`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function createSale(body: { parcelId: string; saleDate: string; salePrice: number }) {
  return request<SaleDto>(`/api/Sales`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function createAssessment(body: {
  parcelId: string;
  taxYear: number;
  landValue: number;
  buildingValue: number;
  marketValueEstimate?: number | null;
}) {
  return request<AssessmentDto>(`/api/Assessments`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}




////////////////////////////////////////////////////////////////

// // frontend/src/api/client.ts
// export const API_BASE =
//   import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5101";

// type RequestOptions = RequestInit & {
//   allow404?: boolean; // if true, return null on 404 instead of throwing
// };

// async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
//   const res = await fetch(`${API_BASE}${path}`, {
//     ...options,
//     headers: {
//       "Content-Type": "application/json",
//       ...(options.headers || {}),
//     },
//   });

//   // If caller wants to treat 404 as "no data"
//   if (res.status === 404 && options.allow404) {
//     return null as unknown as T;
//   }

//   if (!res.ok) {
//     const text = await res.text().catch(() => "");
//     throw new Error(`API ${res.status}: ${text || res.statusText}`);
//   }

//   if (res.status === 204) return undefined as T;
//   return (await res.json()) as T;
// }

// /* ---------- DTO Types (match backend DTOs) ---------- */

// export type AssessmentSnapshotDto = {
//   taxYear: number;
//   landValue: number;
//   buildingValue: number;
//   assessedValue: number;
//   notes?: string | null;
// };

// export type ParcelSummaryDto = {
//   id: string;
//   parcelNumber: string;
//   siteAddress: string;
//   landAreaSqFt: number;
//   latitude: number | null;
//   longitude: number | null;
//   ownerName?: string | null;
//   jurisdictionName?: string | null;
//   latestAssessment?: AssessmentSnapshotDto | null;
// };

// export type ParcelDetailDto = {
//   id: string;
//   parcelNumber: string;
//   siteAddress: string;
//   landAreaSqFt: number;
//   latitude: number | null;
//   longitude: number | null;
//   ownerId?: string | null;
//   owner?: string | null;
//   jurisdictionId?: string | null;
//   jurisdiction?: string | null;
// };

// export type AssessmentDto = {
//   id: string;
//   taxYear: number;
//   landValue: number;
//   buildingValue: number;
//   assessedValue: number;
//   notes?: string | null;
//   createdAt: string;
//   marketValueEstimate?: number | null;
// };

// export type SaleDto = {
//   id: string;
//   saleDate: string;
//   salePrice: number;
//   assessmentToSaleRatio: number;
// };

// /* ---------------- API functions ---------------- */

// export function searchParcels(query: string) {
//   const q = query.trim();
//   const url = q ? `/api/Parcels?query=${encodeURIComponent(q)}` : `/api/Parcels`;
//   return request<ParcelSummaryDto[]>(url);
// }

// export function getParcel(id: string) {
//   return request<ParcelDetailDto>(`/api/Parcels/${id}`);
// }

// // IMPORTANT: this endpoint expects a PARCEL GUID (id)
// export async function getAssessmentsByParcel(parcelId: string) {
//   // Treat 404 as "no assessments found" rather than a hard error
//   const data = await request<AssessmentDto[] | null>(
//     `/api/Assessments/byParcel/${parcelId}`,
//     { allow404: true }
//   );
//   return data ?? [];
// }

// export async function getSalesByParcel(parcelId: string) {
//   const data = await request<SaleDto[] | null>(
//     `/api/Sales/by-parcel/${parcelId}`,
//     { allow404: true }
//   );
//   return data ?? [];
// }
