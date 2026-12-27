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
  const stroke = (points: PointM[], radius = 1.2) => ({ points, radius });

  test("rough paint over a house becomes the house", () => {
    const pieces = roofFromBrush([stroke(scribble(0.5, 0, 15, 7))], [rect(20, 0, 15, 8), house]);
    expect(pieces).toEqual([{ outline: house, oneSide: false }]);
  });
  test("a circle around a house becomes the house", () => {
    const loop: PointM[] = [[-1, -1], [16, -1], [16, 9], [-1, 9], [-1, 1]];
    expect(roofFromBrush([stroke(loop)], [house])).toEqual([{ outline: house, oneSide: false }]);
  });
  test("a loose circle still becomes the house", () => {
    const loop: PointM[] = [[-3, -3], [18, -3], [18, 11], [-3, 11], [-3, -1]];
    expect(roofFromBrush([stroke(loop)], [house])).toEqual([{ outline: house, oneSide: false }]);
  });
  test("paint on one side marks that side only", () => {
    const [piece, ...rest] = roofFromBrush([stroke([[1, 2], [14, 2]], 1.5)], [house]);
    expect(rest).toEqual([]);
    expect(piece.oneSide).toBe(true);
    expect(outlineArea(piece.outline)).toBeCloseTo(60, 1);
  });
  test("without a known building, a circled roof keeps the size that was circled", () => {
    const loop: PointM[] = [[0, 0], [15, 0], [15, 8], [0, 8], [0, 1]];
    const [piece] = roofFromBrush([stroke(loop)], []);
    expect(outlineArea(piece.outline)).toBeGreaterThan(110);
    expect(outlineArea(piece.outline)).toBeLessThan(130);
  });
  test("without a known building, paint keeps its own shape", () => {
    const [piece] = roofFromBrush([stroke(scribble(1.2, 1.2, 12.6, 6))], []);
    expect(outlineArea(piece.outline)).toBeGreaterThan(110);
    expect(outlineArea(piece.outline)).toBeLessThan(130);
  });
  test("part of a long terrace is not blown up to the whole terrace", () => {
    const [piece] = roofFromBrush([stroke(scribble(21, 1, 6, 6))], [rect(0, 0, 60, 8)]);
    expect(outlineArea(piece.outline)).toBeLessThan(80);
  });
  test("two separate roofs give two pieces, a stray dab gives none", () => {
    const pieces = roofFromBrush(
      [stroke(scribble(0, 1, 15, 6)), stroke(scribble(30, 1, 6, 6)), stroke([[60, 60]], 0.8)],
      [house]
    );
    expect(pieces).toHaveLength(2);
  });
  test("no strokes, no roof", () => {
    expect(roofFromBrush([], [house])).toEqual([]);
  });
});
