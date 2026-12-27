/** Corner or point in metres on a local plane: x = east, y = north. */
export type PointM = readonly [x: number, y: number];

const PANEL_LONG_M = 1.76;
const PANEL_SHORT_M = 1.13;
const GAP_M = 0.04;
const EDGE_MARGIN_M = 0.3;

export function inside([x, y]: PointM, poly: readonly PointM[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/**
 * Example placement of up to `count` panels inside a roof outline: a grid along
 * the roof's longest edge, filled from the southern side. For illustration only,
 * the estimate itself never depends on it. Returns fewer when they don't fit.
 */
export function layoutPanels(roof: readonly PointM[], count: number): PointM[][] {
  if (roof.length < 3 || count <= 0) return [];

  let angle = 0;
  let longest = 0;
  roof.forEach(([x, y], i) => {
    const [nx, ny] = roof[(i + 1) % roof.length];
    const length = Math.hypot(nx - x, ny - y);
    if (length > longest) {
      longest = length;
      angle = Math.atan2(ny - y, nx - x);
    }
  });
  // Point the rows' "up" axis north, so the first rows are the southern ones.
  if (Math.cos(angle) < 0) angle += Math.PI;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const toWorld = (u: number, v: number): PointM => [u * cos - v * sin, u * sin + v * cos];
  const local = roof.map(([x, y]): PointM => [x * cos + y * sin, y * cos - x * sin]);

  const us = local.map((p) => p[0]);
  const vs = local.map((p) => p[1]);
  const [u0, u1] = [Math.min(...us) + EDGE_MARGIN_M, Math.max(...us) - EDGE_MARGIN_M];
  const [v0, v1] = [Math.min(...vs) + EDGE_MARGIN_M, Math.max(...vs) - EDGE_MARGIN_M];

  const grid = (w: number, h: number): PointM[][] => {
    const cells: PointM[][] = [];
    const cols = Math.floor((u1 - u0 + GAP_M) / (w + GAP_M));
    const start = u0 + (u1 - u0 - cols * (w + GAP_M) + GAP_M) / 2;
    for (let v = v0; v + h <= v1; v += h + GAP_M) {
      for (let c = 0; c < cols; c++) {
        const u = start + c * (w + GAP_M);
        const corners: PointM[] = [[u, v], [u + w, v], [u + w, v + h], [u, v + h]];
        if (corners.every((p) => inside(p, local))) cells.push(corners);
      }
    }
    return cells;
  };

  const lying = grid(PANEL_LONG_M, PANEL_SHORT_M);
  const standing = grid(PANEL_SHORT_M, PANEL_LONG_M);
  const best = lying.length >= Math.min(count, standing.length) ? lying : standing;
  return best.slice(0, count).map((cell) => cell.map(([u, v]) => toWorld(u, v)));
}
