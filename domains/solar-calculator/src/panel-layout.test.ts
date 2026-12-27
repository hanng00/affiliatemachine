import { expect, test } from "bun:test";
import { layoutPanels, type PointM } from "./panel-layout";

const rect: PointM[] = [[0, 0], [12, 0], [12, 8], [0, 8]];

test("places the requested number of panels, southern rows first", () => {
  const panels = layoutPanels(rect, 6);
  expect(panels).toHaveLength(6);
  for (const [, y] of panels.flat()) expect(y).toBeLessThan(2);
});

test("southern rows come first whichever way the outline is drawn", () => {
  const panels = layoutPanels([...rect].reverse(), 6);
  for (const [, y] of panels.flat()) expect(y).toBeLessThan(2);
});

test("never places a panel outside an L-shaped roof", () => {
  const roof: PointM[] = [[0, 0], [12, 0], [12, 4], [5, 4], [5, 10], [0, 10]];
  const panels = layoutPanels(roof, 100);
  expect(panels.length).toBeGreaterThan(10);
  for (const [x, y] of panels.flat()) expect(x < 5 || y < 4).toBe(true);
});

test("returns fewer panels when they don't fit, none without a roof", () => {
  expect(layoutPanels([[0, 0], [3, 0], [3, 3], [0, 3]], 50).length).toBeLessThan(5);
  expect(layoutPanels([], 5)).toEqual([]);
});
