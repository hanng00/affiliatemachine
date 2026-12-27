import { describe, expect, test } from "bun:test";
import type { PointM } from "./panel-layout";
import { outlineArea, pickBuilding, roofFromBrush, splitRoof } from "./roof-outline";

const rect = (x: number, y: number, w: number, h: number): PointM[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const house = rect(0, 0, 15, 8);
const scribble = (x: number, y: number, w: number, h: number): PointM[] => {
  const points: PointM[] = [];
  for (let v = y; v <= y + h; v += 2) points.push(...((points.length / 2) % 2 ? [[x + w, v], [x, v]] : [[x, v], [x + w, v]]) as PointM[]);
  return points;
};

describe("pickBuilding", () => {
  const shed = rect(-6, 0, 4, 4);
  const neighbour = rect(30, 0, 15, 8);

  test("takes the building the address lies in, whatever the order", () => {
    expect(pickBuilding([5, 4], [neighbour, shed, house])).toBe(2);
  });
  test("takes the nearest house over a closer shed", () => {
    expect(pickBuilding([-1.5, -3], [neighbour, shed, house])).toBe(2);
  });
  test("falls back to a small building, and to nothing when out of reach", () => {
    expect(pickBuilding([-1, 2], [shed])).toBe(0);
    expect(pickBuilding([100, 100], [house], 10)).toBe(-1);
    expect(pickBuilding([0, 0], [])).toBe(-1);
  });
});

describe("splitRoof", () => {
  test("gives two equal halves along the long side, south first", () => {
    const [south, north] = splitRoof(house);
    expect(outlineArea(south)).toBeCloseTo(60, 1);
    expect(outlineArea(north)).toBeCloseTo(60, 1);
    expect(Math.max(...south.map((p) => p[1]))).toBeCloseTo(4, 1);
  });
  test("does not depend on the direction the outline is drawn in", () => {
    const [south] = splitRoof([...house].reverse());
    expect(Math.max(...south.map((p) => p[1]))).toBeCloseTo(4, 1);
  });
  test("halves an L-shaped roof too", () => {
    const l: PointM[] = [[0, 0], [16, 0], [16, 7], [7, 7], [7, 14], [0, 14]];
    const [south, north] = splitRoof(l);
    expect(outlineArea(south)).toBeCloseTo(outlineArea(l) / 2, 1);
    expect(outlineArea(north)).toBeCloseTo(outlineArea(l) / 2, 1);
  });
});

describe("roofFromBrush", () => {
  const brush = (...args: Parameters<typeof roofFromBrush>) => roofFromBrush(...args).pieces;
  const stroke = (points: PointM[], radius = 1.2) => ({ points, radius });

  test("rough paint over a house becomes the house", () => {
    const pieces = brush([stroke(scribble(0.5, 0, 15, 7))], [rect(20, 0, 15, 8), house]);
    expect(pieces).toEqual([{ outline: house, oneSide: false }]);
  });
  test("a circle around a house becomes the house", () => {
    const loop: PointM[] = [[-1, -1], [16, -1], [16, 9], [-1, 9], [-1, 1]];
    expect(brush([stroke(loop)], [house])).toEqual([{ outline: house, oneSide: false }]);
  });
  test("a loose circle still becomes the house", () => {
    const loop: PointM[] = [[-3, -3], [18, -3], [18, 11], [-3, 11], [-3, -1]];
    expect(brush([stroke(loop)], [house])).toEqual([{ outline: house, oneSide: false }]);
  });
  test("paint on one side marks that side only", () => {
    const [piece, ...rest] = brush([stroke([[1, 2], [14, 2]], 1.5)], [house]);
    expect(rest).toEqual([]);
    expect(piece.oneSide).toBe(true);
    expect(outlineArea(piece.outline)).toBeCloseTo(60, 1);
  });
  test("without a known building, a circled roof keeps the size that was circled", () => {
    const loop: PointM[] = [[0, 0], [15, 0], [15, 8], [0, 8], [0, 1]];
    const [piece] = brush([stroke(loop)], []);
    expect(outlineArea(piece.outline)).toBeGreaterThan(110);
    expect(outlineArea(piece.outline)).toBeLessThan(130);
  });
  test("without a known building, paint keeps its own shape", () => {
    const [piece] = brush([stroke(scribble(1.2, 1.2, 12.6, 6))], []);
    expect(outlineArea(piece.outline)).toBeGreaterThan(110);
    expect(outlineArea(piece.outline)).toBeLessThan(130);
  });
  test("part of a long terrace is not blown up to the whole terrace", () => {
    const [piece] = brush([stroke(scribble(21, 1, 6, 6))], [rect(0, 0, 60, 8)]);
    expect(outlineArea(piece.outline)).toBeLessThan(80);
  });
  test("two separate roofs give two pieces, a stray dab gives none", () => {
    const pieces = brush(
      [stroke(scribble(0, 1, 15, 6)), stroke(scribble(30, 1, 6, 6)), stroke([[60, 60]], 0.8)],
      [house]
    );
    expect(pieces).toHaveLength(2);
  });
  test("no strokes, no roof", () => {
    expect(brush([], [house])).toEqual([]);
  });

  describe("correcting an existing marking", () => {
    const base = [{ outline: house, oneSide: false }];
    const erase = (points: PointM[], radius = 1.2) => ({ points, radius, erase: true });

    test("erasing an end makes the roof smaller and it stays that way", () => {
      const [piece] = brush([erase(scribble(10, 0, 6, 8))], [house], base);
      expect(outlineArea(piece.outline)).toBeGreaterThan(60);
      expect(outlineArea(piece.outline)).toBeLessThan(80);
      expect(piece.oneSide).toBe(false);
    });
    test("erasing one side leaves the other side, not to be halved again", () => {
      const [piece, ...rest] = brush([erase([[0, 6.2], [15, 6.2]], 2.2)], [house], base);
      expect(rest).toEqual([]);
      expect(piece.oneSide).toBe(true);
      expect(outlineArea(piece.outline)).toBeGreaterThan(50);
      expect(outlineArea(piece.outline)).toBeLessThan(66);
    });
    test("a chimney erased in the middle is kept, and said so", () => {
      const result = roofFromBrush([erase([[7, 4]])], [house], base);
      expect(result.keptHole).toBe(true);
      expect(result.pieces).toEqual(base);
    });
    test("adding next to the marking makes it bigger, the untouched rest is exact", () => {
      const far = { outline: rect(40, 0, 10, 8), oneSide: true };
      const pieces = brush([stroke(scribble(15, 1, 5, 6))], [house], [...base, far]);
      expect(pieces).toHaveLength(2);
      expect(pieces.some((p) => outlineArea(p.outline) > 150)).toBe(true);
      expect(pieces).toContainEqual(far);
    });
    test("erasing everything leaves nothing, a miss changes nothing", () => {
      expect(brush([erase(scribble(-1, -1, 17, 10))], [house], base)).toEqual([]);
      expect(brush([erase([[30, 30]])], [house], base)).toEqual(base);
    });
    test("painting back what was erased restores the house", () => {
      const pieces = brush([erase([[15, 4]]), stroke([[13, 4], [14, 4]], 1.5)], [house], base);
      expect(pieces.reduce((n, p) => n + outlineArea(p.outline), 0)).toBeGreaterThan(115);
    });
  });
});
