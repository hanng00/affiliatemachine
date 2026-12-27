import type { LatLngTuple } from "leaflet";

interface OverpassElement {
  type: "way" | "relation";
  geometry?: { lat: number; lon: number }[];
  members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[];
}

/** Building outlines from OpenStreetMap within `radius` metres of a point, in no useful order. */
export async function fetchBuildings(lat: number, lon: number, radius: number): Promise<LatLngTuple[][]> {
  const near = `["building"](around:${radius},${lat},${lon});`;
  const query = `[out:json][timeout:8];(way${near}relation${near});out geom;`;
  const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  const { elements } = (await res.json()) as { elements: OverpassElement[] };

  return elements
    .flatMap((el) =>
      el.type === "way" ? [el.geometry] : (el.members ?? []).filter((m) => m.role === "outer").map((m) => m.geometry)
    )
    .flatMap((ring) => {
      // Outer rings split over several ways aren't closed on their own; skip those.
      if (!ring || ring.length < 4) return [];
      const [first, last] = [ring[0], ring[ring.length - 1]];
      if (first.lat !== last.lat || first.lon !== last.lon) return [];
      return [ring.slice(0, -1).map((p): LatLngTuple => [p.lat, p.lon])];
    });
}
