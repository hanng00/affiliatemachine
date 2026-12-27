import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import area from "@turf/area";
import { polygon as turfPolygon } from "@turf/helpers";
import { layoutPanels, type PointM } from "@affiliate/solar-calculator";
import type { Coordinates } from "@/lib/geocode";
import "leaflet/dist/leaflet.css";

interface RoofMapProps {
  /** House to zoom to and outline. Null shows the whole country, to find it by hand. */
  target: Coordinates | null;
  onAreaChange: (sqm: number) => void;
  /** Panels to sketch on a roof of the given area. */
  panelCount: (sqm: number) => number;
}

const SWEDEN_CENTER: L.LatLngTuple = [59.3293, 18.0686];
const POLY_STYLE: L.PathOptions = { color: "#fff", weight: 2, fillOpacity: 0.1 };
const POLY_STYLE_SELECTED: L.PathOptions = { color: "#fff", weight: 3, fillOpacity: 0.15 };
const PANEL_STYLE: L.PathOptions = {
  color: "#6F86A6",
  weight: 0.5,
  fillColor: "#1B2A41",
  fillOpacity: 0.95,
  interactive: false,
};

/** Draggable corner handle for editing a finished polygon. */
const VERTEX_ICON = L.divIcon({
  className: "",
  html: '<span style="display:block;width:14px;height:14px;margin:7px;box-sizing:border-box;border-radius:9999px;background:#fff;border:2px solid #14202B;cursor:move"></span>',
  // Larger than the dot, so a finger can grab it.
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

/** One finished roof area: its polygon, the draggable corner markers, and points. */
interface RoofPolygon {
  id: number;
  polygon: L.Polygon;
  panels: L.LayerGroup;
  vertexMarkers: L.Marker[];
  points: L.LatLng[];
  auto: boolean;
}

/** Query OSM Overpass for building footprint at a given point. */
async function fetchBuildingPolygon(lat: number, lon: number): Promise<L.LatLngTuple[] | null> {
  const query = `[out:json][timeout:5];(way["building"](around:30,${lat},${lon}););out body;>;out skel qt;`;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json() as {
      elements: Array<{ type: string; id: number; lat?: number; lon?: number; nodes?: number[] }>;
    };

    const nodes = new Map<number, [number, number]>();
    const ways: number[][] = [];

    for (const el of data.elements) {
      if (el.type === "node" && el.lat != null && el.lon != null) {
        nodes.set(el.id, [el.lat, el.lon]);
      } else if (el.type === "way" && el.nodes) {
        ways.push(el.nodes);
      }
    }

    if (ways.length === 0) return null;

    // Pick the closest building (first way, Overpass returns sorted by distance).
    const wayNodes = ways[0];
    const coords: L.LatLngTuple[] = [];
    for (const nid of wayNodes) {
      const c = nodes.get(nid);
      if (c) coords.push(c);
    }
    return coords.length >= 3 ? coords : null;
  } catch {
    return null;
  }
}

function computePolyArea(latlngs: L.LatLng[]): number {
  if (latlngs.length < 3) return 0;
  const ring: [number, number][] = latlngs.map((p) => [p.lng, p.lat]);
  ring.push(ring[0]);
  return Math.round(area(turfPolygon([ring])));
}

const M_PER_DEG_LAT = 111_320;

/** Example panel placement for a roof outline, as map coordinates. */
function panelOutlines(roof: L.LatLng[], count: number): L.LatLngTuple[][] {
  const origin = roof[0];
  const mPerDegLng = M_PER_DEG_LAT * Math.cos((origin.lat * Math.PI) / 180);
  const metres = roof.map((p): PointM => [
    (p.lng - origin.lng) * mPerDegLng,
    (p.lat - origin.lat) * M_PER_DEG_LAT,
  ]);
  return layoutPanels(metres, count).map((panel) =>
    panel.map(([x, y]): L.LatLngTuple => [origin.lat + y / M_PER_DEG_LAT, origin.lng + x / mPerDegLng])
  );
}

/** Lightweight, render-friendly view of a roof area for the UI list. */
interface RoofAreaInfo {
  id: number;
  sqm: number;
  auto: boolean;
}

export default function RoofMap({ target, onAreaChange, panelCount }: RoofMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Finished roof areas (Leaflet layers live here; React state mirrors them).
  const roofsRef = useRef<RoofPolygon[]>([]);
  const idCounter = useRef(0);
  const selectedIdRef = useRef<number | null>(null);

  // In-progress drawing state.
  const pointsRef = useRef<L.LatLng[]>([]);
  const tempLineRef = useRef<L.Polyline | null>(null);
  const drawMarkersRef = useRef<L.CircleMarker[]>([]);
  /** Removes the drawing listeners of the drawing in progress. */
  const stopDrawRef = useRef<(() => void) | null>(null);

  const [mode, setMode] = useState<"idle" | "drawing" | "done">("idle");
  const [cornerCount, setCornerCount] = useState(0);
  const [areas, setAreas] = useState<RoofAreaInfo[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  /** Recompute total + push state up, and refresh the UI list from Leaflet truth. */
  function syncState() {
    const list: RoofAreaInfo[] = roofsRef.current.map((r) => ({
      id: r.id,
      sqm: computePolyArea(r.points),
      auto: r.auto,
    }));
    setAreas(list);
    onAreaChange(list.reduce((sum, a) => sum + a.sqm, 0));
  }

  function drawPanels(roof: RoofPolygon) {
    roof.panels.clearLayers();
    for (const outline of panelOutlines(roof.points, panelCount(computePolyArea(roof.points)))) {
      L.polygon(outline, PANEL_STYLE).addTo(roof.panels);
    }
  }

  function setSelected(id: number | null) {
    selectedIdRef.current = id;
    setSelectedId(id);
    for (const r of roofsRef.current) {
      const isSel = r.id === id;
      r.polygon.setStyle(isSel ? POLY_STYLE_SELECTED : POLY_STYLE);
      // Corner handles are only shown for the selected roof to keep the
      // common (single roof) case uncluttered.
      for (const m of r.vertexMarkers) {
        if (isSel) m.addTo(mapRef.current!);
        else mapRef.current!.removeLayer(m);
      }
    }
  }

  /** Build draggable corner markers for a finished roof and wire live editing. */
  function attachVertexHandles(roof: RoofPolygon) {
    const map = mapRef.current!;
    roof.vertexMarkers.forEach((m) => map.removeLayer(m));
    roof.vertexMarkers = roof.points.map((pt, i) => {
      const marker = L.marker(pt, { icon: VERTEX_ICON, draggable: true });
      marker.on("drag", () => {
        roof.points[i] = marker.getLatLng();
        roof.polygon.setLatLngs(roof.points);
        drawPanels(roof);
        syncState();
      });
      return marker;
    });
  }

  function removeRoof(id: number) {
    const map = mapRef.current;
    if (!map) return;
    const roof = roofsRef.current.find((r) => r.id === id);
    if (!roof) return;
    map.removeLayer(roof.polygon);
    map.removeLayer(roof.panels);
    roof.vertexMarkers.forEach((m) => map.removeLayer(m));
    roofsRef.current = roofsRef.current.filter((r) => r.id !== id);

    if (selectedIdRef.current === id) {
      const next = roofsRef.current[roofsRef.current.length - 1]?.id ?? null;
      setSelected(next);
    }
    syncState();
    if (roofsRef.current.length === 0) setMode("idle");
  }

  function clearAllRoofs() {
    const map = mapRef.current;
    if (!map) return;
    for (const r of roofsRef.current) {
      map.removeLayer(r.polygon);
      map.removeLayer(r.panels);
      r.vertexMarkers.forEach((m) => map.removeLayer(m));
    }
    roofsRef.current = [];
    selectedIdRef.current = null;
    setSelectedId(null);
    clearDrawing();
    setMode("idle");
    syncState();
  }

  /** Drop the in-progress drawing: its listeners, points and visuals. */
  function clearDrawing() {
    const map = mapRef.current;
    if (!map) return;
    stopDrawRef.current?.();
    stopDrawRef.current = null;
    setCornerCount(0);
    if (tempLineRef.current) { map.removeLayer(tempLineRef.current); tempLineRef.current = null; }
    drawMarkersRef.current.forEach((m) => map.removeLayer(m));
    drawMarkersRef.current = [];
    pointsRef.current = [];
  }

  /** Turn the in-progress points into a finished, editable roof area. */
  function commitRoof(points: L.LatLng[], auto: boolean) {
    const map = mapRef.current!;
    const polygon = L.polygon(points, POLY_STYLE).addTo(map);
    const id = ++idCounter.current;
    const roof: RoofPolygon = { id, polygon, vertexMarkers: [], points: [...points], auto, panels: L.layerGroup().addTo(map) };
    polygon.on("click", () => setSelected(id));
    drawPanels(roof);
    attachVertexHandles(roof);
    roofsRef.current.push(roof);
    setSelected(id);
    syncState();
    setMode("done");
  }

  function finishPolygon() {
    const map = mapRef.current;
    const points = pointsRef.current;
    if (!map || points.length < 3) return;
    const snapshot = [...points];
    clearDrawing();
    commitRoof(snapshot, false);
  }

  function handleDrawClick(e: L.LeafletMouseEvent) {
    const map = mapRef.current!;
    const points = pointsRef.current;

    // Close polygon if clicking near the first point
    if (points.length >= 3) {
      const first = map.latLngToContainerPoint(points[0]);
      const click = map.latLngToContainerPoint(e.latlng);
      if (first.distanceTo(click) < 15) {
        finishPolygon();
        return;
      }
    }

    points.push(e.latlng);
    setCornerCount(points.length);

    // Visual: dot at each vertex
    const marker = L.circleMarker(e.latlng, {
      radius: 5, color: "#14202B", fillColor: "#fff", fillOpacity: 1, weight: 2,
    }).addTo(map);
    drawMarkersRef.current.push(marker);

    // Update temp line
    if (tempLineRef.current) map.removeLayer(tempLineRef.current);
    if (points.length > 1) {
      tempLineRef.current = L.polyline(points, { color: "#fff", weight: 2, dashArray: "5,5" }).addTo(map);
    }
  }

  function handleDrawDblClick(e: L.LeafletMouseEvent) {
    L.DomEvent.stop(e as unknown as Event);
    finishPolygon();
  }

  function handleDrawMove(e: L.LeafletMouseEvent) {
    const points = pointsRef.current;
    const map = mapRef.current!;
    if (points.length === 0) return;

    // Show preview line from last point to cursor
    if (tempLineRef.current) map.removeLayer(tempLineRef.current);
    tempLineRef.current = L.polyline([...points, e.latlng], {
      color: "#fff", weight: 2, dashArray: "5,5",
    }).addTo(map);
  }

  function startDraw() {
    const map = mapRef.current;
    if (!map) return;
    clearDrawing();
    setMode("drawing");
    map.doubleClickZoom.disable();
    map.getContainer().style.cursor = "crosshair";
    map.on("click", handleDrawClick);
    map.on("dblclick", handleDrawDblClick);
    map.on("mousemove", handleDrawMove);
    stopDrawRef.current = () => {
      map.off("click", handleDrawClick);
      map.off("dblclick", handleDrawDblClick);
      map.off("mousemove", handleDrawMove);
      map.getContainer().style.cursor = "";
      map.doubleClickZoom.enable();
    };
  }

  /** Auto-draw building from OSM data as a new editable roof area. */
  async function autoDrawBuilding(lat: number, lon: number) {
    const map = mapRef.current;
    const coords = await fetchBuildingPolygon(lat, lon);
    // Unmounted, or the visitor already drew the roof by hand while we waited.
    if (!coords || !map || mapRef.current !== map || roofsRef.current.length > 0) return;
    clearDrawing();
    const latlngs = coords.map(([la, lo]) => L.latLng(la, lo));
    commitRoof(latlngs, true);
  }

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SWEDEN_CENTER,
      zoom: 5,
      zoomControl: true,
    });
    mapRef.current = map;

    L.tileLayer(
      "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
      { maxZoom: 21, attribution: "Imagery &copy; Google" }
    ).addTo(map);

    setTimeout(() => map.invalidateSize(), 0);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Declared after the effect that creates the map, so the map exists here.
  useEffect(() => {
    if (!target) return;
    clearAllRoofs();
    mapRef.current?.setView([target.lat, target.lon], 20);
    autoDrawBuilding(target.lat, target.lon);
  }, [target]);

  const hasRoofs = areas.length > 0;
  const totalSqm = areas.reduce((sum, a) => sum + a.sqm, 0);
  const anyAuto = areas.some((a) => a.auto);

  const mapButton =
    "flex min-h-12 items-center rounded bg-white px-4 text-base font-semibold text-foreground hover:bg-muted";

  return (
    <div className="isolate flex flex-col">
      <div className="relative">
        <div ref={containerRef} className="h-[22rem] w-full lg:h-[38rem]" />

        <div className="pointer-events-none absolute inset-x-4 bottom-8 z-1000 flex flex-wrap items-end justify-between gap-2 [&>*]:pointer-events-auto">
          {mode === "drawing" ? (
            <>
              <p className="rounded bg-foreground px-4 py-3 text-base text-white">
                {cornerCount === 0 ? "Tryck på takets första hörn" : "Tryck på nästa hörn"}
              </p>
              {cornerCount >= 3 && (
                <button type="button" onClick={finishPolygon} className="btn min-h-12 px-5 text-base">
                  Klar
                </button>
              )}
            </>
          ) : (
            <>
              {hasRoofs && (
                <p className="flex min-h-12 items-center rounded bg-foreground px-4 text-base text-white">
                  {totalSqm} m² markerat
                </p>
              )}
              <button type="button" onClick={startDraw} className={mapButton}>
                {hasRoofs ? "Lägg till takyta" : "Rita taket själv"}
              </button>
            </>
          )}
        </div>
      </div>

      {hasRoofs && (
        <div className="wrap py-4 text-base lg:px-6">
          <p className="text-muted-foreground">
            Dra i hörnen för att justera taket.{" "}
            {anyAuto && "Konturen kommer från OpenStreetMap. "}
            Panelerna visar ett exempel på placering.
          </p>
          <ul className="mt-2">
            {areas.map((a, i) => (
              <li key={a.id} className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setSelected(a.id)}
                  aria-pressed={a.id === selectedId}
                  className={`min-h-11 text-left ${a.id === selectedId ? "font-semibold" : ""}`}
                >
                  Takyta {i + 1}, {a.sqm} m²
                </button>
                <button
                  type="button"
                  onClick={() => removeRoof(a.id)}
                  aria-label={`Ta bort takyta ${i + 1}`}
                  className="min-h-11 text-muted-foreground underline underline-offset-4 hover:text-destructive"
                >
                  Ta bort
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
