import { inside, type PointM } from "./panel-layout";

/** One brush stroke in metres on the local plane. */
export interface BrushStroke {
  points: readonly PointM[];
  radius: number;
  /** Removes from the marking instead of adding to it. */
  erase?: boolean;
}

export interface BrushedRoof {
  pieces: RoofPiece[];
  /** A hole was erased inside the roof. It is kept, since chimneys and windows are already deducted. */
  keptHole: boolean;
}

/** A marked piece of roof. `oneSide` means only one side of the ridge is marked. */
export interface RoofPiece {
  outline: PointM[];
  oneSide: boolean;
}

/** Smaller buildings are usually sheds and garages, so a house nearby goes first. */
const MIN_HOUSE_SQM = 50;
/** A roof side counts as brushed when this much of it is covered. */
const SNAP_COVERAGE = 0.5;
/** Loose paint may be this many times bigger than the buildings under it. */
const MAX_SLOPPINESS = 3;
const MIN_PIECE_SQM = 4;
/** A stroke is an outline, not a fill, when its bare middle is at least this share of it. */
const LOOP_HOLE_SHARE = 0.15;

function signedArea(poly: readonly PointM[]): number {
  let sum = 0;
  poly.forEach(([x, y], i) => {
    const [nx, ny] = poly[(i + 1) % poly.length];
    sum += x * ny - nx * y;
  });
  return sum / 2;
}

export const outlineArea = (poly: readonly PointM[]) => Math.abs(signedArea(poly));

function distanceToSegment([px, py]: PointM, [ax, ay]: PointM, [bx, by]: PointM): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Metres from a point to a building, 0 when the point is inside it. */
function distanceTo(point: PointM, poly: readonly PointM[]): number {
  if (inside(point, poly)) return 0;
  return Math.min(...poly.map((p, i) => distanceToSegment(point, p, poly[(i + 1) % poly.length])));
}

/**
 * Index of the building an address point belongs to: the one it lies in, else the
 * nearest house, else the nearest building of any size. -1 when none is within reach.
 */
export function pickBuilding(
  point: PointM,
  buildings: readonly (readonly PointM[])[],
  maxDistance = Infinity
): number {
  let best = -1;
  let bestRank = Infinity;
  buildings.forEach((b, i) => {
    const distance = distanceTo(point, b);
    if (distance > maxDistance) return;
    const rank = distance > 0 && outlineArea(b) < MIN_HOUSE_SQM ? 1e6 + distance : distance;
    if (rank < bestRank) [best, bestRank] = [i, rank];
  });
  return best;
}

/**
 * Split a roof into two equal halves along its length, the more southern one first.
 * Assumes the ridge follows the long side, which an outline alone can't confirm.
 */
export function splitRoof(roof: readonly PointM[]): [south: PointM[], north: PointM[]] {
  // Long side of the smallest rectangle around the roof.
  let angle = 0;
  let smallest = Infinity;
  roof.forEach(([x, y], i) => {
    const [nx, ny] = roof[(i + 1) % roof.length];
    const a = Math.atan2(ny - y, nx - x);
    const us = roof.map(([px, py]) => px * Math.cos(a) + py * Math.sin(a));
    const vs = roof.map(([px, py]) => py * Math.cos(a) - px * Math.sin(a));
    const w = Math.max(...us) - Math.min(...us);
    const h = Math.max(...vs) - Math.min(...vs);
    if (w * h < smallest - 1e-6) {
      smallest = w * h;
      angle = w >= h ? a : a + Math.PI / 2;
    }
  });
  // Keep "across the ridge" pointing north, so lower values are the southern side.
  if (Math.cos(angle) < 0) angle += Math.PI;
  const across = ([x, y]: PointM) => y * Math.cos(angle) - x * Math.sin(angle);

  const cut = (at: number, sign: 1 | -1): PointM[] => {
    const out: PointM[] = [];
    roof.forEach((p, i) => {
      const q = roof[(i + 1) % roof.length];
      const dp = (at - across(p)) * sign;
      const dq = (at - across(q)) * sign;
      if (dp >= 0) out.push(p);
      if (dp * dq < 0) {
        const t = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    return out;
  };

  let lo = Math.min(...roof.map(across));
  let hi = Math.max(...roof.map(across));
  const half = outlineArea(roof) / 2;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (outlineArea(cut(mid, 1)) < half) lo = mid;
    else hi = mid;
  }
  return [cut(lo, 1), cut(lo, -1)];
}

/** Drop points that lie within `tolerance` of a straight line (Douglas-Peucker). */
function simplify(line: PointM[], tolerance: number): PointM[] {
  if (line.length < 3) return line;
  let far = 0;
  let max = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const d = distanceToSegment(line[i], line[0], line[line.length - 1]);
    if (d > max) [max, far] = [d, i];
  }
  if (max <= tolerance) return [line[0], line[line.length - 1]];
  return [...simplify(line.slice(0, far + 1), tolerance).slice(0, -1), ...simplify(line.slice(far), tolerance)];
}

/**
 * Turn rough brush strokes into roof pieces. Brushing over a roof and circling it
 * both work. Where the paint covers a known building it becomes that building's
 * exact outline, or the one side that was brushed; elsewhere it keeps its own shape.
 * Strokes on top of an existing marking (`base`) change it and are kept as drawn.
 */
export function roofFromBrush(
  strokes: readonly BrushStroke[],
  buildings: readonly (readonly PointM[])[],
  base: readonly RoofPiece[] = []
): BrushedRoof {
  if (strokes.length === 0) return { pieces: [...base], keptHole: false };
  const all = [...strokes.flatMap((s) => s.points), ...base.flatMap((p) => p.outline)];
  const reach = Math.max(...strokes.map((s) => s.radius));
  const x0 = Math.min(...all.map((p) => p[0])) - reach;
  const y0 = Math.min(...all.map((p) => p[1])) - reach;
  const width = Math.max(...all.map((p) => p[0])) + reach - x0;
  const height = Math.max(...all.map((p) => p[1])) + reach - y0;
  const cell = Math.max(0.25, Math.max(width, height) / 400);
  // One empty cell all around, so the outside is always connected.
  const cols = Math.ceil(width / cell) + 2;
  const rows = Math.ceil(height / cell) + 2;
  const centre = (i: number): PointM => [
    x0 + ((i % cols) - 0.5) * cell,
    y0 + (Math.floor(i / cols) - 0.5) * cell,
  ];
  const neighbours = (i: number) => {
    const c = i % cols;
    return [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, i - cols, i + cols].filter(
      (n) => n >= 0 && n < cols * rows
    );
  };
  const flood = (start: number, open: (i: number) => boolean, seen: Uint8Array): number[] => {
    const found = [start];
    seen[start] = 1;
    for (let k = 0; k < found.length; k++) {
      for (const n of neighbours(found[k])) {
        if (!seen[n] && open(n)) {
          seen[n] = 1;
          found.push(n);
        }
      }
    }
    return found;
  };
  /** Fill enclosed holes, returns how many cells that were. */
  const fillHoles = (mask: Uint8Array): number => {
    const outside = new Uint8Array(mask.length);
    flood(0, (i) => !mask[i], outside);
    let holes = 0;
    mask.forEach((on, i) => {
      if (!on && !outside[i]) {
        mask[i] = 1;
        holes++;
      }
    });
    return holes;
  };

  const paint = new Uint8Array(cols * rows);
  const erased = new Uint8Array(cols * rows);
  /** Which base piece a cell belongs to, counted from 1. */
  const owner = new Uint8Array(cols * rows);
  base.forEach((piece, k) => {
    for (let i = 0; i < owner.length; i++) if (inside(centre(i), piece.outline)) owner[i] = k + 1;
  });
  owner.forEach((o, i) => (paint[i] = o ? 1 : 0));
  const baseCells = base.map((_, k) => owner.reduce((n, o) => n + (o === k + 1 ? 1 : 0), 0));

  for (const { points, radius, erase } of strokes) {
    const mask = new Uint8Array(cols * rows);
    let length = 0;
    const segments = points.map((p, i) => [p, points[Math.min(i + 1, points.length - 1)]] as const);
    for (const [a, b] of segments) length += Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [first, last] = [points[0], points[points.length - 1]];
    // Nobody closes a circle exactly.
    if (Math.hypot(last[0] - first[0], last[1] - first[1]) < length / 4) segments.push([last, first]);

    for (const [a, b] of segments) {
      const c0 = Math.floor((Math.min(a[0], b[0]) - radius - x0) / cell);
      const c1 = Math.ceil((Math.max(a[0], b[0]) + radius - x0) / cell) + 1;
      const r0 = Math.floor((Math.min(a[1], b[1]) - radius - y0) / cell);
      const r1 = Math.ceil((Math.max(a[1], b[1]) + radius - y0) / cell) + 1;
      for (let r = Math.max(1, r0); r <= Math.min(rows - 2, r1); r++) {
        for (let c = Math.max(1, c0); c <= Math.min(cols - 2, c1); c++) {
          const i = r * cols + c;
          if (!mask[i] && distanceToSegment(centre(i), a, b) <= radius) mask[i] = 1;
        }
      }
    }
    const holes = fillHoles(mask);
    const total = mask.reduce((n, on) => n + on, 0);
    // Circled: the roof ends where the finger went, not at the outer edge of the paint.
    const circled = holes > total * LOOP_HOLE_SHARE;
    mask.forEach((on, i) => {
      if (!on || (circled && !inside(centre(i), points))) return;
      if (erase && paint[i]) erased[i] = 1;
      if (!erase) erased[i] = 0;
      paint[i] = erase ? 0 : 1;
    });
  }
  fillHoles(paint);
  const keptHole = erased.some((on, i) => on === 1 && paint[i] === 1);

  const roofs = buildings.map((outline) => ({ outline: [...outline], sides: splitRoof(outline) }));
  const pieces: RoofPiece[] = [];
  const seen = new Uint8Array(paint.length);
  for (let i = 0; i < paint.length; i++) {
    if (!paint[i] || seen[i]) continue;
    const cells = flood(i, (n) => paint[n] === 1, seen);
    const painted = cells.length * cell * cell;
    if (painted < MIN_PIECE_SQM) continue;

    const owners = [...new Set(cells.map((n) => owner[n]))];
    const cutInto = cells.some((n) => neighbours(n).some((m) => erased[m] && !paint[m]));
    const under = owners.filter((o) => o > 0).map((o) => base[o - 1]);
    const added = owners.includes(0);
    if (!added && cells.length === owners.reduce((n, o) => n + baseCells[o - 1], 0)) {
      pieces.push(...under);
      continue;
    }

    const spots = cells.map(centre);
    const coveredSides = (sides: PointM[][]) =>
      sides.filter((s) => spots.filter((p) => inside(p, s)).length * cell * cell >= outlineArea(s) * SNAP_COVERAGE);
    // A corrected marking must stay as corrected, so it never snaps back.
    if (under.length > 0 || cutInto) {
      const sameSide = under.length > 0 && !added && under.every((p) => p.oneSide);
      const oneSide = sameSide || roofs.some(({ sides }) => coveredSides(sides).length === 1);
      pieces.push({ outline: trace(cells), oneSide });
      continue;
    }

    const snapped = roofs.flatMap(({ outline, sides }): RoofPiece[] => {
      const covered = coveredSides(sides);
      if (covered.length === 2) return [{ outline, oneSide: false }];
      return covered.map((s) => ({ outline: s, oneSide: true }));
    });
    // Much more paint than building: the map data is missing something, so trust the paint.
    if (snapped.reduce((sum, p) => sum + outlineArea(p.outline), 0) >= painted / MAX_SLOPPINESS) {
      pieces.push(...snapped);
    } else {
      pieces.push({ outline: trace(cells), oneSide: false });
    }
  }
  return { pieces, keptHole };

  /** Outline of a hole-free group of cells. */
  function trace(cells: number[]): PointM[] {
    const own = new Set(cells);
    // Cell edges with the group on their left, keyed by start corner.
    const stride = cols + 1;
    const next = new Map<number, number[]>();
    const edge = (from: number, to: number) => next.set(from, [...(next.get(from) ?? []), to]);
    for (const i of cells) {
      const corner = Math.floor(i / cols) * stride + (i % cols);
      if (!own.has(i - cols)) edge(corner, corner + 1);
      if (!own.has(i + 1)) edge(corner + 1, corner + 1 + stride);
      if (!own.has(i + cols)) edge(corner + 1 + stride, corner + stride);
      if (!own.has(i - 1)) edge(corner + stride, corner);
    }
    const loops: PointM[][] = [];
    while (next.size > 0) {
      const loop: PointM[] = [];
      let at = next.keys().next().value!;
      while (next.has(at)) {
        loop.push([x0 + ((at % stride) - 1) * cell, y0 + (Math.floor(at / stride) - 1) * cell]);
        const outs = next.get(at)!;
        const to = outs.pop()!;
        if (outs.length === 0) next.delete(at);
        at = to;
      }
      loops.push(loop);
    }
    // Diagonal contacts can pinch off slivers; the outline is the big one.
    const outer = loops.reduce((a, b) => (outlineArea(b) > outlineArea(a) ? b : a));
    // Split at the point furthest from the start, so both halves simplify well.
    let far = 0;
    outer.forEach((p, i) => {
      const d = (q: PointM) => Math.hypot(q[0] - outer[0][0], q[1] - outer[0][1]);
      if (d(p) > d(outer[far])) far = i;
    });
    return [
      ...simplify(outer.slice(0, far + 1), 0.4).slice(0, -1),
      ...simplify([...outer.slice(far), outer[0]], 0.4).slice(0, -1),
    ];
  }
}
