import { useEffect, useRef } from "react";

import Map from "@arcgis/core/Map";
import MapView from "@arcgis/core/views/MapView";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer";
import Graphic from "@arcgis/core/Graphic";
import Point from "@arcgis/core/geometry/Point";
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol";
import * as webMercatorUtils from "@arcgis/core/geometry/support/webMercatorUtils";

import { getParcelsInBbox, type ParcelMapPointDto } from "../api/client";

function money(n: number) {
  const v = Number.isFinite(n) ? n : 0;
  try {
    return v.toLocaleString(undefined, { style: "currency", currency: "USD" });
  } catch {
    return `$${v.toLocaleString()}`;
  }
}

function escapeHtml(s: string) {
  return (s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function popupHtml(p: ParcelMapPointDto) {
  const a = p.latestAssessment;
  const s = p.latestSale;

  const assessed = a?.assessedValue != null ? money(a.assessedValue) : "—";
  const land = a?.landValue != null ? money(a.landValue) : "—";
  const bldg = a?.buildingValue != null ? money(a.buildingValue) : "—";

  const salePrice = s?.salePrice != null ? money(s.salePrice) : "—";
  const saleDate = s?.saleDate ? new Date(s.saleDate).toLocaleDateString() : "—";

  return `
    <div style="font-size:13px; line-height:1.5">
      <div><b>Address:</b> ${escapeHtml(p.siteAddress)}</div>
      <div><b>Jurisdiction:</b> ${escapeHtml(p.jurisdictionName ?? "—")}</div>
      <div><b>Land Area:</b> ${Number(p.landAreaSqFt ?? 0).toLocaleString()} sq ft</div>
      <div><b>Lat/Lon:</b> ${p.latitude}, ${p.longitude}</div>
      <hr/>
      <div style="margin-top:6px"><b>Latest Assessment</b></div>
      <div>Tax Year: ${a?.taxYear ?? "—"}</div>
      <div>Land: ${land}</div>
      <div>Building: ${bldg}</div>
      <div>Total: ${assessed}</div>
      <hr/>
      <div style="margin-top:6px"><b>Latest Sale</b></div>
      <div>Date: ${saleDate}</div>
      <div>Price: ${salePrice}</div>
    </div>
  `;
}

export function ParcelMap(props: {
  height?: number;
  initialCenter?: [number, number]; // [lon, lat]
  initialZoom?: number;
}) {
  const { height = 520, initialCenter = [-75.1652, 39.9526], initialZoom = 11 } = props;

  const divRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<MapView | null>(null);
  const layerRef = useRef<GraphicsLayer | null>(null);

  useEffect(() => {
    if (!divRef.current) return;

    const map = new Map({ basemap: "streets-vector" });
    const layer = new GraphicsLayer();
    map.add(layer);

    const view = new MapView({
      container: divRef.current,
      map,
      center: initialCenter,
      zoom: initialZoom
    });

    viewRef.current = view;
    layerRef.current = layer;

    return () => {
      view.destroy();
      viewRef.current = null;
      layerRef.current = null;
    };
  }, [initialCenter, initialZoom]);

  useEffect(() => {
    const view = viewRef.current;
    const layer = layerRef.current;
    if (!view || !layer) return;

    let aborted = false;
    let timer: number | null = null;

    const symbol = new SimpleMarkerSymbol({
      style: "circle",
      size: 9
    });

    async function loadForExtent() {
      if (!view.extent) return;

      // Convert extent to WGS84 lon/lat (EPSG:4326)
      const geoExtent = webMercatorUtils.webMercatorToGeographic(view.extent) as __esri.Extent;
      if (!geoExtent) return;

      const parcels = await getParcelsInBbox({
        west: geoExtent.xmin,
        south: geoExtent.ymin,
        east: geoExtent.xmax,
        north: geoExtent.ymax,
        limit: 1500
      });

      if (aborted) return;

      layer.removeAll();

      for (const p of parcels) {
        if (p.latitude == null || p.longitude == null) continue;

        const pt = new Point({
          longitude: p.longitude,
          latitude: p.latitude
        });

        layer.add(
          new Graphic({
            geometry: pt,
            symbol,
            attributes: p,
            popupTemplate: {
              title: `Parcel ${p.parcelNumber}`,
              content: popupHtml(p)
            }
          })
        );
      }
    }

    const handle = view.watch("extent", () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        loadForExtent().catch(() => {});
      }, 450);
    });

    view.when(() => {
      loadForExtent().catch(() => {});
    });

    return () => {
      aborted = true;
      handle.remove();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={divRef}
      style={{
        height,
        width: "100%",
        borderRadius: 14,
        border: "1px solid #222",
        overflow: "hidden"
      }}
    />
  );
}
