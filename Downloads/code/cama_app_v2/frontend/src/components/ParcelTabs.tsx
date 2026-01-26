import { useEffect, useMemo, useState } from "react";
import type {
  ParcelDetailDto,
  AssessmentDto,
  SaleDto,
  OwnerDto,
  JurisdictionDto,
} from "../api/client";
import {
  getAssessmentsByParcel,
  getSalesByParcel,
  getOwner,
  getJurisdiction,
} from "../api/client";

type TabKey = "overview" | "assessments" | "sales" | "owner" | "jurisdiction";

function formatMoney(n: number) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${n}`;
  }
}

function formatNumber(n: number) {
  return new Intl.NumberFormat(undefined).format(n);
}

export default function ParcelTabs({ parcel }: { parcel: ParcelDetailDto }) {
  const [tab, setTab] = useState<TabKey>("overview");

  const [assessments, setAssessments] = useState<AssessmentDto[]>([]);
  const [sales, setSales] = useState<SaleDto[]>([]);
  const [owner, setOwner] = useState<OwnerDto | null>(null);
  const [jurisdiction, setJurisdiction] = useState<JurisdictionDto | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latestAssessment = useMemo(() => {
    if (!assessments.length) return null;
    // Your endpoint already returns desc by CreatedAt, but keep it safe:
    return [...assessments].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
  }, [assessments]);

  // Load tab data on demand (only when needed)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError(null);
      setLoading(true);

      try {
        if (tab === "assessments") {
          const data = await getAssessmentsByParcel(parcel.id);
          if (!cancelled) setAssessments(data);
        }

        if (tab === "sales") {
          const data = await getSalesByParcel(parcel.id);
          if (!cancelled) setSales(data);
        }

        if (tab === "owner") {
          if (!parcel.ownerId) {
            if (!cancelled) setOwner(null);
          } else {
            const data = await getOwner(parcel.ownerId);
            if (!cancelled) setOwner(data);
          }
        }

        if (tab === "jurisdiction") {
          if (!parcel.jurisdictionId) {
            if (!cancelled) setJurisdiction(null);
          } else {
            const data = await getJurisdiction(parcel.jurisdictionId);
            if (!cancelled) setJurisdiction(data);
          }
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Failed to load data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [tab, parcel.id, parcel.ownerId, parcel.jurisdictionId]);

  // When user selects a new parcel, reset tab + stale data
  useEffect(() => {
    setTab("overview");
    setAssessments([]);
    setSales([]);
    setOwner(null);
    setJurisdiction(null);
    setError(null);
    setLoading(false);
  }, [parcel.id]);

  const TabButton = ({ k, label }: { k: TabKey; label: string }) => {
    const active = tab === k;
    return (
      <button
        onClick={() => setTab(k)}
        className={[
          "px-3 py-1.5 rounded-lg text-sm font-semibold transition",
          active
            ? "bg-white text-black"
            : "bg-white/5 text-white hover:bg-white/10",
        ].join(" ")}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <TabButton k="overview" label="Overview" />
        <TabButton k="assessments" label="Assessments" />
        <TabButton k="sales" label="Sales" />
        <TabButton k="owner" label="Owner" />
        <TabButton k="jurisdiction" label="Jurisdiction" />
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">
          {error}
        </div>
      )}

      {loading && (
        <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-sm">
          Loading…
        </div>
      )}

      {/* ---- Overview ---- */}
      {tab === "overview" && (
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-lg font-bold">Parcel</div>
            <div className="mt-2 text-sm leading-6 text-white/90">
              <div><span className="text-white/60">Parcel #:</span> {parcel.parcelNumber}</div>
              <div><span className="text-white/60">Address:</span> {parcel.siteAddress}</div>
              <div>
                <span className="text-white/60">Land area:</span>{" "}
                {formatNumber(parcel.landAreaSqFt)} sq ft
              </div>
              <div>
                <span className="text-white/60">Lat/Lon:</span>{" "}
                {parcel.latitude ?? "—"} / {parcel.longitude ?? "—"}
              </div>
              <div className="mt-2 text-white/60">
                Owner: {parcel.owner ?? "—"} <br />
                Jurisdiction: {parcel.jurisdiction ?? "—"}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-lg font-bold">Latest Assessment</div>
            <div className="mt-2 text-sm text-white/90">
              {latestAssessment ? (
                <div className="leading-6">
                  <div><span className="text-white/60">Tax Year:</span> {latestAssessment.taxYear}</div>
                  <div><span className="text-white/60">Land:</span> {formatMoney(latestAssessment.landValue)}</div>
                  <div><span className="text-white/60">Building:</span> {formatMoney(latestAssessment.buildingValue)}</div>
                  <div><span className="text-white/60">Assessed:</span> {formatMoney(latestAssessment.assessedValue)}</div>
                  <div><span className="text-white/60">Market:</span> {latestAssessment.marketValueEstimate ? formatMoney(latestAssessment.marketValueEstimate) : "—"}</div>
                  <div><span className="text-white/60">Created:</span> {new Date(latestAssessment.createdAt).toLocaleString()}</div>
                </div>
              ) : (
                <div className="text-white/70">No assessments found for this parcel.</div>
              )}
              <div className="mt-3 text-xs text-white/60">
                Tip: open the Assessments tab to load the full list.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---- Assessments ---- */}
      {tab === "assessments" && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-lg font-bold">Assessments</div>
          {!assessments.length ? (
            <div className="mt-2 text-sm text-white/70">No assessments found.</div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-white/70">
                  <tr className="border-b border-white/10">
                    <th className="py-2 text-left">Tax Year</th>
                    <th className="py-2 text-right">Land</th>
                    <th className="py-2 text-right">Building</th>
                    <th className="py-2 text-right">Assessed</th>
                    <th className="py-2 text-right">Market</th>
                    <th className="py-2 text-right">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((a) => (
                    <tr key={a.id} className="border-b border-white/5">
                      <td className="py-2">{a.taxYear}</td>
                      <td className="py-2 text-right">{formatMoney(a.landValue)}</td>
                      <td className="py-2 text-right">{formatMoney(a.buildingValue)}</td>
                      <td className="py-2 text-right">{formatMoney(a.assessedValue)}</td>
                      <td className="py-2 text-right">
                        {a.marketValueEstimate ? formatMoney(a.marketValueEstimate) : "—"}
                      </td>
                      <td className="py-2 text-right">{new Date(a.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ---- Sales ---- */}
      {tab === "sales" && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-lg font-bold">Sales</div>
          {!sales.length ? (
            <div className="mt-2 text-sm text-white/70">No sales found.</div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-white/70">
                  <tr className="border-b border-white/10">
                    <th className="py-2 text-left">Sale Date</th>
                    <th className="py-2 text-right">Sale Price</th>
                    <th className="py-2 text-right">Assessment-to-Sale</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((s) => (
                    <tr key={s.id} className="border-b border-white/5">
                      <td className="py-2">{s.saleDate}</td>
                      <td className="py-2 text-right">{formatMoney(s.salePrice)}</td>
                      <td className="py-2 text-right">
                        {Number.isFinite(s.assessmentToSaleRatio)
                          ? s.assessmentToSaleRatio.toFixed(3)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ---- Owner ---- */}
      {tab === "owner" && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-lg font-bold">Owner</div>
          {!parcel.ownerId ? (
            <div className="mt-2 text-sm text-white/70">This parcel has no ownerId.</div>
          ) : owner ? (
            <div className="mt-2 text-sm leading-6 text-white/90">
              <div><span className="text-white/60">Name:</span> {owner.name}</div>
              <div><span className="text-white/60">Mailing:</span> {owner.mailingAddress ?? "—"}</div>
              <div className="mt-2 text-xs text-white/60">OwnerId: {owner.id}</div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-white/70">Owner not found.</div>
          )}
        </div>
      )}

      {/* ---- Jurisdiction ---- */}
      {tab === "jurisdiction" && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-lg font-bold">Jurisdiction</div>
          {!parcel.jurisdictionId ? (
            <div className="mt-2 text-sm text-white/70">This parcel has no jurisdictionId.</div>
          ) : jurisdiction ? (
            <div className="mt-2 text-sm leading-6 text-white/90">
              <div><span className="text-white/60">Name:</span> {jurisdiction.name}</div>
              <div><span className="text-white/60">Code:</span> {jurisdiction.code ?? "—"}</div>
              <div className="mt-2 text-xs text-white/60">JurisdictionId: {jurisdiction.id}</div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-white/70">Jurisdiction not found.</div>
          )}
        </div>
      )}
    </div>
  );
}
