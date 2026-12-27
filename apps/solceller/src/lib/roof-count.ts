import { apiHostname } from "@affiliate/sites";
import { siteConfig } from "@/config/site";
import type { Coordinates } from "@/lib/geocode";

const MIN_WORTH_SHOWING = 50;

/**
 * Count this roof and get how many different roofs were calculated in the last 30
 * days, or null while that is too few to show.
 *
 * Only five hex digits of a hash leave the browser. That is enough to count the same
 * address once, but about ten Swedish buildings share each value, so it doesn't point
 * to a house, and nothing is stored on the visitor's device.
 */
export async function countRoof({ lat, lon }: Coordinates): Promise<number | null> {
  try {
    const place = new TextEncoder().encode(`${lat.toFixed(4)},${lon.toFixed(4)}`);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", place));
    const roof = Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 5);
    const api = import.meta.env.DEV ? "http://localhost:8787" : `https://${apiHostname(siteConfig.domain)}`;
    const res = await fetch(`${api}/roof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roof }),
    });
    if (!res.ok) return null;
    const { count } = (await res.json()) as { count: number };
    return count >= MIN_WORTH_SHOWING ? count : null;
  } catch {
    return null;
  }
}
