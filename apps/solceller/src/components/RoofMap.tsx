import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import area from "@turf/area";
import { polygon as turfPolygon } from "@turf/helpers";
import {
  layoutPanels,
  pickBuilding,
  roofFromBrush,
  splitRoof,
  type PointM,
  type RoofPiece,
} from "@affiliate/solar-calculator";
import { fetchBuildings } from "@/lib/buildings";
import type { Coordinates } from "@/lib/geocode";
import "leaflet/dist/leaflet.css";

interface RoofMapProps {
  /** House to zoom to and propose. Null shows the whole country, to find it by hand. */
  target: Coordinates | null;
  onAreaChange: (sqm: number) => void;
  /** Panels to sketch on a roof of the given area. */
  panelCount: (sqm: number) => number;
  /** Count only the sunnier side of the roof until the visitor says otherwise. */
  oneSideByDefault: boolean;
}

/** A marked roof on the map. `oneSide` means only one side of the ridge is marked. */
interface Mark {
  outline: L.LatLng[];
  oneSide: boolean;
}

interface Stroke {
  points: L.LatLng[];
  radius: number;
  erase: boolean;
}

/** One step while marking, so it can be undone. "clear" removes the marking so far. */
type Edit = Stroke | "clear";

const SWEDEN_CENTER: L.LatLngTuple = [59.3293, 18.0686];
const SEARCH_RADIUS_M = 50;
/** Satellite photos and map outlines can be a little apart. */
const TAP_REACH_M = 3;
/** Closer than this, single houses are big enough to tap and brush. */
const HOUSE_ZOOM = 18;
const BRUSH_RADIUS_PX = 18;

const NEIGHBOUR_STYLE: L.PathOptions = { color: "#fff", weight: 1, opacity: 0.55, fill: false, interactive: false };
const ROOF_STYLE: L.PathOptions = { color: "#fff", weight: 3, fillOpacity: 0.12, interactive: false };
const PANEL_STYLE: L.PathOptions = {
  color: "#6F86A6",
  weight: 0.5,
  fillColor: "#1B2A41",
  fillOpacity: 0.95,
  interactive: false,
};

function outlineSqm(latlngs: L.LatLng[]): number {
  if (latlngs.length < 3) return 0;
  const ring: [number, number][] = latlngs.map((p) => [p.lng, p.lat]);
  ring.push(ring[0]);
  return area(turfPolygon([ring]));
}

const M_PER_DEG_LAT = 111_320;

/** Flat plane in metres around a point, and back to map coordinates. */
function localPlane(origin: L.LatLng) {
  const mPerDegLng = M_PER_DEG_LAT * Math.cos((origin.lat * Math.PI) / 180);
  return {
    toMetres: (p: L.LatLng): PointM => [(p.lng - origin.lng) * mPerDegLng, (p.lat - origin.lat) * M_PER_DEG_LAT],
    toMap: ([x, y]: PointM) => L.latLng(origin.lat + y / M_PER_DEG_LAT, origin.lng + x / mPerDegLng),
  };
}

function nearestBuilding(point: L.LatLng, buildings: L.LatLng[][], reach: number): L.LatLng[] | undefined {
  const { toMetres } = localPlane(point);
  return buildings[pickBuilding([0, 0], buildings.map((b) => b.map(toMetres)), reach)];
}

export default function RoofMap({ target, onAreaChange, panelCount, oneSideByDefault }: RoofMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const roofLayerRef = useRef<L.LayerGroup | null>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const editsRef = useRef<Edit[]>([]);
  /** Repaints the marking in progress. */
  const repaintRef = useRef(() => {});
  const buildingsRef = useRef<L.LatLng[][]>([]);
  /** Only the latest lookup may change the map. */
  const lookupRef = useRef(0);

  const [buildings, setBuildings] = useState<L.LatLng[][]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [oneSide, setOneSide] = useState(oneSideByDefault);
  const [brushing, setBrushing] = useState(false);
  const [erasing, setErasing] = useState(false);
  const erasingRef = useRef(false);
  const [editCount, setEditCount] = useState(0);
  /** Where to demonstrate the gesture, until the visitor tries it. */
  const [demoAt, setDemoAt] = useState<L.Point | null>(null);
  const [closeUp, setCloseUp] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  /** The part of each marked roof that the estimate counts. */
  const counted = marks.map((m) => {
    if (m.oneSide || !oneSide) return m.outline;
    const { toMetres, toMap } = localPlane(m.outline[0]);
    return splitRoof(m.outline.map(toMetres))[0].map(toMap);
  });
  const countedSqm = Math.round(counted.reduce((sum, o) => sum + outlineSqm(o), 0));

  async function loadBuildings(at: L.LatLng) {
    const found = (await fetchBuildings(at.lat, at.lng, SEARCH_RADIUS_M)).map((ring) => ring.map((p) => L.latLng(p)));
    buildingsRef.current = found;
    setBuildings(found);
    return found;
  }

  /** Propose the house at a point: what the search found, or where the visitor tapped. */
  async function propose(at: L.LatLng, reach: number, known: L.LatLng[][]) {
    const lookup = ++lookupRef.current;
    let roof = nearestBuilding(at, known, reach);
    if (!roof) {
      setNotice("Letar efter huset…");
      try {
        const found = await loadBuildings(at);
        if (lookup !== lookupRef.current || !mapRef.current) return;
        roof = nearestBuilding(at, found, reach);
      } catch {
        if (lookup !== lookupRef.current || !mapRef.current) return;
      }
    }
    if (!roof) {
      setNotice("Inget hus hittades här. Markera taket själv.");
      return;
    }
    setNotice(null);
    setMarks([{ outline: roof, oneSide: false }]);
    mapRef.current?.fitBounds(L.latLngBounds(roof), { maxZoom: 20, padding: [40, 40] });
  }

  const hasMarks = marks.length > 0;

  function startBrush() {
    const map = mapRef.current!;
    lookupRef.current++;
    setNotice(null);
    editsRef.current = [];
    setEditCount(0);
    selectTool(false);
    setBrushing(true);
    const at = map.getCenter();
    setDemoAt(map.latLngToContainerPoint(hasMarks ? L.latLngBounds(marks.flatMap((m) => m.outline)).getCenter() : at));
    // Known outlines tidy up the marking. Without them it counts as drawn.
    if (!nearestBuilding(at, buildingsRef.current, SEARCH_RADIUS_M)) loadBuildings(at).catch(() => {});
  }

  function selectTool(erase: boolean) {
    erasingRef.current = erase;
    setErasing(erase);
  }

  function changeEdits(change: (edits: Edit[]) => void) {
    change(editsRef.current);
    setEditCount(editsRef.current.length);
    repaintRef.current();
  }

  /** What the visitor sees while marking: the marking to start from and the strokes on it. */
  function currentEdits(): { base: Mark[]; strokes: Stroke[] } {
    const cleared = editsRef.current.lastIndexOf("clear");
    return {
      base: cleared < 0 ? marks : [],
      strokes: editsRef.current.slice(cleared + 1) as Stroke[],
    };
  }

  function finishBrush() {
    const { base, strokes } = currentEdits();
    if (strokes.length === 0) {
      setMarks(base);
    } else {
      const { toMetres, toMap } = localPlane(strokes[0].points[0]);
      const { pieces, keptHole } = roofFromBrush(
        strokes.map((s) => ({ ...s, points: s.points.map(toMetres) })),
        buildingsRef.current.map((b) => b.map(toMetres)),
        base.map((m): RoofPiece => ({ ...m, outline: m.outline.map(toMetres) }))
      );
      setMarks(pieces.map((p) => ({ ...p, outline: p.outline.map(toMap) })));
      if (keptHole) setNotice("Skorstenar och takfönster är redan borträknade.");
      else if (pieces.length === 0) setNotice("Inget tak är markerat.");
    }
    setDemoAt(null);
    setBrushing(false);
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
    roofLayerRef.current = L.layerGroup().addTo(map);
    map.on("zoomend", () => setCloseUp(map.getZoom() >= HOUSE_ZOOM));

    setTimeout(() => mapRef.current === map && map.invalidateSize(), 0);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Declared after the effect that creates the map, so the map exists here.
  useEffect(() => {
    if (!target) return;
    setMarks([]);
    setBuildings([]);
    buildingsRef.current = [];
    mapRef.current?.setView([target.lat, target.lon], 20);
    propose(L.latLng(target.lat, target.lon), SEARCH_RADIUS_M, []);
  }, [target]);

  useEffect(() => {
    const layer = roofLayerRef.current!;
    layer.clearLayers();
    for (const b of buildings) L.polygon(b, NEIGHBOUR_STYLE).addTo(layer);
    // While brushing, the old mark would only be in the way.
    if (brushing) return;
    marks.forEach((m, i) => {
      L.polygon(m.outline, ROOF_STYLE).addTo(layer);
      const { toMetres, toMap } = localPlane(m.outline[0]);
      for (const panel of layoutPanels(counted[i].map(toMetres), panelCount(outlineSqm(counted[i])))) {
        L.polygon(panel.map(toMap), PANEL_STYLE).addTo(layer);
      }
    });
  }, [buildings, marks, oneSide, brushing]);

  useEffect(() => onAreaChange(countedSqm), [countedSqm]);

  // Tapping a house proposes it instead.
  useEffect(() => {
    const map = mapRef.current!;
    if (brushing || !closeUp) return;
    const onTap = (e: L.LeafletMouseEvent) => propose(e.latlng, TAP_REACH_M, buildingsRef.current);
    map.on("click", onTap);
    return () => void map.off("click", onTap);
  }, [brushing, closeUp]);

  // Brush: one finger marks or erases, two fingers still move and zoom the map.
  useEffect(() => {
    if (!brushing) return;
    const map = mapRef.current!;
    const box = map.getContainer();
    const canvas = paintRef.current!;
    const fingers = new Set<number>();
    let current: Stroke | null = null;

    const metresPerPx = () => {
      const c = map.latLngToContainerPoint(map.getCenter());
      return map.distance(map.containerPointToLatLng(c), map.containerPointToLatLng(c.add([100, 0]))) / 100;
    };

    repaintRef.current = () => {
      const { x: width, y: height } = map.getSize();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = ctx.strokeStyle = "#fff";
      ctx.lineCap = ctx.lineJoin = "round";
      const trace = (points: L.LatLng[]) => {
        ctx.beginPath();
        points.map((p) => map.latLngToContainerPoint(p)).forEach((p) => ctx.lineTo(p.x, p.y));
      };
      const { base, strokes } = currentEdits();
      for (const m of base) {
        trace(m.outline);
        ctx.fill();
      }
      const scale = metresPerPx();
      for (const s of strokes) {
        ctx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
        ctx.lineWidth = (2 * s.radius) / scale;
        // A single tap still leaves a dot.
        trace(s.points.length > 1 ? s.points : [s.points[0], s.points[0]]);
        ctx.stroke();
      }
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest(".leaflet-control")) return;
      setDemoAt(null);
      fingers.add(e.pointerId);
      if (fingers.size > 1) {
        // The first finger was the start of a pinch, not a stroke.
        if (current) changeEdits((edits) => edits.pop());
        current = null;
        return;
      }
      const stroke: Stroke = {
        points: [map.mouseEventToLatLng(e)],
        radius: BRUSH_RADIUS_PX * metresPerPx(),
        erase: erasingRef.current,
      };
      current = stroke;
      changeEdits((edits) => edits.push(stroke));
    };
    const move = (e: PointerEvent) => {
      if (!current || !fingers.has(e.pointerId)) return;
      current.points.push(map.mouseEventToLatLng(e));
      repaintRef.current();
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      current = null;
    };
    const repaint = () => repaintRef.current();

    map.dragging.disable();
    map.doubleClickZoom.disable();
    map.boxZoom.disable();
    box.style.cursor = "crosshair";
    // Leaflet only blocks page scrolling while its own dragging is on.
    box.style.touchAction = "none";
    map.on("move zoom zoomend resize", repaint);
    box.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    repaint();
    return () => {
      map.dragging.enable();
      map.doubleClickZoom.enable();
      map.boxZoom.enable();
      box.style.cursor = "";
      box.style.touchAction = "";
      map.off("move zoom zoomend resize", repaint);
      box.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      repaintRef.current = () => {};
    };
  }, [brushing]);

  const mapButton =
    "flex min-h-12 items-center rounded bg-white px-4 text-base font-semibold text-foreground hover:bg-muted";
  const label = brushing
    ? editCount === 0 && (erasing ? "Dra över det som ska bort" : "Dra över taket")
    : notice ?? (closeUp ? !hasMarks && "Tryck på ditt hus" : "Zooma in på ditt hus");

  return (
    <div className="isolate flex flex-col">
      <div className="relative">
        <div ref={containerRef} className="h-[22rem] w-full lg:h-[38rem]" />

        {brushing && (
          <canvas ref={paintRef} className="pointer-events-none absolute inset-0 z-1000 h-full w-full opacity-60" />
        )}
        {demoAt && <GestureDemo at={demoAt} />}

        {brushing && (hasMarks || editCount > 0) && (
          <div className="absolute right-4 top-3 z-1000 flex rounded bg-white p-1">
            {[
              { erase: false, text: "Markera" },
              { erase: true, text: "Sudda" },
            ].map((t) => (
              <button
                key={t.text}
                type="button"
                aria-pressed={erasing === t.erase}
                onClick={() => selectTool(t.erase)}
                className={`min-h-11 rounded-sm px-4 text-base font-semibold ${
                  erasing === t.erase ? "bg-foreground text-white" : "text-foreground hover:bg-muted"
                }`}
              >
                {t.text}
              </button>
            ))}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-4 bottom-8 z-1000 flex flex-wrap items-end justify-end gap-2 [&>button]:pointer-events-auto">
          {label && (
            <p role="status" className="mr-auto rounded bg-foreground px-4 py-3 text-base leading-snug text-white">
              {label}
            </p>
          )}
          {brushing ? (
            <>
              {editCount > 0 ? (
                <button type="button" onClick={() => changeEdits((edits) => edits.pop())} className={mapButton}>
                  Ångra
                </button>
              ) : (
                hasMarks && (
                  <button type="button" onClick={() => changeEdits((edits) => edits.push("clear"))} className={mapButton}>
                    Rensa
                  </button>
                )
              )}
              <button type="button" onClick={finishBrush} className="btn min-h-12 px-5 text-base">
                Klar
              </button>
            </>
          ) : (
            closeUp && (
              <button type="button" onClick={startBrush} className={mapButton}>
                {hasMarks ? "Ändra markering" : "Markera taket"}
              </button>
            )
          )}
        </div>
      </div>

      {hasMarks && !brushing && (
        <div className="wrap py-4 text-base lg:px-6">
          {marks.some((m) => !m.oneSide) && (
            <fieldset className="mb-3 flex flex-wrap items-center gap-x-6">
              <legend className="font-semibold">Paneler på</legend>
              {[
                { value: true, text: "Ena sidan av taket" },
                { value: false, text: "Hela taket" },
              ].map((o) => (
                <label key={o.text} className="flex min-h-11 cursor-pointer items-center gap-2.5">
                  <input
                    type="radio"
                    name="roof-side"
                    checked={oneSide === o.value}
                    onChange={() => setOneSide(o.value)}
                    className="h-5 w-5 accent-foreground"
                  />
                  {o.text}
                </label>
              ))}
            </fieldset>
          )}
          <p className="text-muted-foreground">
            Vi räknar på {countedSqm} m². Fel hus? Tryck på rätt hus på kartan. Panelerna visar ett exempel på
            placering.{buildings.length > 0 && " Husens konturer kommer från OpenStreetMap."}
          </p>
        </div>
      )}
    </div>
  );
}

/** A finger that sweeps over the roof and leaves a marking, to show what to do. */
function GestureDemo({ at }: { at: L.Point }) {
  return (
    <svg
      aria-hidden="true"
      width="160"
      height="140"
      viewBox="0 0 160 140"
      className="gesture-demo pointer-events-none absolute z-1000 -translate-x-1/2 -translate-y-1/2"
      style={{ left: at.x, top: at.y }}
    >
      <path className="gesture-trail" pathLength="1" d="M30 40H115L30 72H115" />
      <g className="gesture-hand">
        <path
          transform="translate(-9 -2)"
          fill="#fff"
          stroke="#14202B"
          strokeWidth="2"
          strokeLinejoin="round"
          d="M6 4a3.5 3.5 0 0 1 7 0v13l2-1a3 3 0 0 1 4 1 3 3 0 0 1 5 1 3 3 0 0 1 4 3v8c0 7-4 11-11 11-5 0-8-2-10-6L1 24c-1-3 2-5 5-3Z"
        />
      </g>
    </svg>
  );
}
