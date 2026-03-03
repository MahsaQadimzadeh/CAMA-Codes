
// frontend/src/api/client.ts
export const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5101";

type RequestOptions = RequestInit & {
  allow404?: boolean;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      "Content-Type": "application/json"
    }
  });

  if (res.status === 404 && options.allow404) {
    return null as unknown as T;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/* DTO types (match backend DTOs) */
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
  saleDate: string; // backend returns DateTime -> ISO string
  salePrice: number;
  assessmentToSaleRatio: number;
};

// Map endpoint types
export type SaleSnapshotDto = {
  saleDate: string;
  salePrice: number;
};

export type ParcelMapPointDto = {
  id: string;
  parcelNumber: string;
  siteAddress: string;
  landAreaSqFt: number;
  latitude: number;
  longitude: number;
  jurisdictionName?: string | null;
  latestAssessment?: AssessmentSnapshotDto | null;
  latestSale?: SaleSnapshotDto | null;
};

/* API functions */
export function searchParcels(query: string) {
  const q = query.trim();
  const url = q ? `/api/Parcels?query=${encodeURIComponent(q)}` : `/api/Parcels`;
  return request<ParcelSummaryDto[]>(url);
}

export function getParcel(id: string) {
  return request<ParcelDetailDto>(`/api/Parcels/${id}`);
}

export async function getAssessmentsByParcel(parcelId: string) {
  const data = await request<AssessmentDto[] | null>(
    `/api/Parcels/${parcelId}/assessments`,
    { allow404: true }
  );
  return data ?? [];
}

// SalesController is /api/Sales?parcelId=...
export async function getSalesByParcel(parcelId: string) {
  const data = await request<SaleDto[] | null>(
    `/api/Sales?parcelId=${encodeURIComponent(parcelId)}`,
    { allow404: true }
  );
  return data ?? [];
}

// NEW: Get parcels in bbox for map view
export async function getParcelsInBbox(args: {
  west: number;
  south: number;
  east: number;
  north: number;
  limit?: number;
}) {
  const { west, south, east, north, limit = 1500 } = args;

  const url =
    `/api/Parcels/map?west=${encodeURIComponent(west)}` +
    `&south=${encodeURIComponent(south)}` +
    `&east=${encodeURIComponent(east)}` +
    `&north=${encodeURIComponent(north)}` +
    `&limit=${encodeURIComponent(limit)}`;

  const data = await request<ParcelMapPointDto[] | null>(url, { allow404: true });
  return data ?? [];
}


///////////////////////////////////////////////
// // frontend/src/api/client.ts
// export const API_BASE =
//   import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5101";

// type RequestOptions = RequestInit & {
//   allow404?: boolean;
// };

// async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
//   const res = await fetch(`${API_BASE}${path}`, {
//     ...options,
//     headers: {
//       ...(options.headers || {}),
//       "Content-Type": "application/json"
//     }
//   });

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

// /* DTO types (match backend DTOs) */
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
//   saleDate: string; // backend returns DateTime -> ISO string
//   salePrice: number;
//   assessmentToSaleRatio: number;
// };

// // Add near the bottom of client.ts (optional helper type)
// export type JurisdictionInfo = {
//   jurisdictionId: string | null;
//   jurisdictionName: string | null;
// };


// /* API functions */
// export function searchParcels(query: string) {
//   const q = query.trim();
//   const url = q ? `/api/Parcels?query=${encodeURIComponent(q)}` : `/api/Parcels`;
//   return request<ParcelSummaryDto[]>(url);
// }

// export function getParcel(id: string) {
//   return request<ParcelDetailDto>(`/api/Parcels/${id}`);
// }

// // If your backend uses /api/Assessments/byParcel/{id}, change it here.
// // Yours currently works, so keep it.
// export async function getAssessmentsByParcel(parcelId: string) {
//   const data = await request<AssessmentDto[] | null>(
//     `/api/Parcels/${parcelId}/assessments`,
//     { allow404: true }
//   );
//   return data ?? [];
// }

// // ✅ IMPORTANT FIX: your backend SalesController is /api/Sales?parcelId=...
// export async function getSalesByParcel(parcelId: string) {
//   const data = await request<SaleDto[] | null>(
//     `/api/Sales?parcelId=${encodeURIComponent(parcelId)}`,
//     { allow404: true }
//   );
//   return data ?? [];
// }

//////////////////////////////////////////////////////////
// // frontend/src/api/client.ts
// export const API_BASE =
//   import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5101";

// type RequestOptions = RequestInit & {
//   allow404?: boolean;
// };

// async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
//   const res = await fetch(`${API_BASE}${path}`, {
//     ...options,
//     headers: {
//       ...(options.headers || {}),
//       "Content-Type": "application/json",
//     },
//   });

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

// /* DTO types (match backend DTOs) */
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

// // ✅ New: POST DTO for sales (must include isArmsLength per backend)
// export type CreateSaleDto = {
//   parcelId: string;
//   saleDate: string; // ISO string
//   salePrice: number;
//   isArmsLength: boolean;
// };

// /* API functions */
// export function searchParcels(query: string) {
//   const q = query.trim();
//   const url = q ? `/api/Parcels?query=${encodeURIComponent(q)}` : `/api/Parcels`;
//   return request<ParcelSummaryDto[]>(url);
// }

// export function getParcel(id: string) {
//   return request<ParcelDetailDto>(`/api/Parcels/${id}`);
// }

// // Assessments
// export async function getAssessmentsByParcel(parcelId: string) {
//   const data = await request<AssessmentDto[] | null>(
//     `/api/Parcels/${parcelId}/assessments`,
//     { allow404: true }
//   );
//   return data ?? [];
// }

// // Sales (GET via ParcelsController route)
// export async function getSalesByParcel(parcelId: string) {
//   const data = await request<SaleDto[] | null>(
//     `/api/Parcels/${parcelId}/sales`,
//     { allow404: true }
//   );
//   return data ?? [];
// }

// // ✅ New: Sales (POST via SalesController)
// export async function createSale(body: CreateSaleDto) {
//   return request<SaleDto>(`/api/Sales`, {
//     method: "POST",
//     body: JSON.stringify(body),
//   });
// }


/////////////////////////////////////////
// export const API_BASE =
//   import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5101";

// type RequestOptions = RequestInit & {
//   allow404?: boolean;
// };

// async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
//   const res = await fetch(`${API_BASE}${path}`, {
//     ...options,
//     headers: {
//       ...(options.headers || {}),
//       "Content-Type": "application/json"
//     }
//   });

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

// /* DTO types (match backend DTOs) */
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

// /* API functions */
// export function searchParcels(query: string) {
//   const q = query.trim();
//   const url = q ? `/api/Parcels?query=${encodeURIComponent(q)}` : `/api/Parcels`;
//   return request<ParcelSummaryDto[]>(url);
// }

// export function getParcel(id: string) {
//   return request<ParcelDetailDto>(`/api/Parcels/${id}`);
// }

// // Works even if you prefer /api/Parcels/{id}/assessments
// export async function getAssessmentsByParcel(parcelId: string) {
//   const data = await request<AssessmentDto[] | null>(
//     `/api/Parcels/${parcelId}/assessments`,
//     { allow404: true }
//   );
//   return data ?? [];
// }

// export async function getSalesByParcel(parcelId: string) {
//   const data = await request<SaleDto[] | null>(
//     `/api/Parcels/${parcelId}/sales`,
//     { allow404: true }
//   );
//   return data ?? [];
// }
