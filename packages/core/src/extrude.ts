import { rounded } from "./corners.js";
import type { Corner } from "./shape.js";

type Point = readonly [x: number, y: number];
type Edge = readonly [Point, Point];
type Triangle = readonly [Point, Point, Point];

const TOLERANCE = 1e-9;

export function extrude(
  outline: ReadonlyArray<Corner>,
  holes: ReadonlyArray<ReadonlyArray<Corner>>,
  depth: number,
): Float32Array<ArrayBuffer> {
  const outer = counterClockwise(rounded(outline));
  const inner = holes.map((hole) => counterClockwise(rounded(hole)).reverse());
  const data: number[] = [];

  for (const [[x0, y0], [x1, y1]] of [outer, ...inner].flatMap(edgesOf)) {
    const length = Math.hypot(x1 - x0, y1 - y0);
    const normal = [(y1 - y0) / length, (x0 - x1) / length, 0];
    for (const [x, y, z] of [[x0, y0, 0], [x1, y1, 0], [x1, y1, depth], [x0, y0, 0], [x1, y1, depth], [x0, y0, depth]] as const) {
      data.push(x, y, z, ...normal);
    }
  }
  for (const triangle of triangulate(outer, inner)) {
    for (const [z, nz] of [[0, -1], [depth, 1]] as const) {
      for (const [x, y] of triangle) data.push(x, y, z, 0, 0, nz);
    }
  }
  return new Float32Array(data);
}

// The outline must run counter-clockwise and the holes clockwise.
function triangulate(outer: ReadonlyArray<Point>, holes: ReadonlyArray<ReadonlyArray<Point>>): Triangle[] {
  const edges = [outer, ...holes].flatMap(edgesOf);
  const inMaterial = (point: Point) => contains(outer, point) && !holes.some((hole) => contains(hole, point));
  const reach = (hole: ReadonlyArray<Point>) => Math.max(...hole.map(([x]) => x));
  let ring: Point[] = [...outer];
  for (const hole of [...holes].sort((a, b) => reach(b) - reach(a))) ring = bridge(ring, hole, edges, inMaterial);

  const triangles: Triangle[] = [];
  while (ring.length > 3) {
    const at = (i: number) => ring[(i + ring.length) % ring.length]!;
    const ear = ring.findIndex((point, i) => {
      const [before, after] = [at(i - 1), at(i + 1)];
      return area(before, point, after) > TOLERANCE && !ring.some((other) => inside(other, before, point, after));
    });
    if (ear !== -1) {
      triangles.push([at(ear - 1), ring[ear]!, at(ear + 1)]);
      ring.splice(ear, 1);
      continue;
    }
    const flat = ring.findIndex((point, i) => Math.abs(area(at(i - 1), point, at(i + 1))) <= TOLERANCE);
    if (flat === -1) throw new Error("The outline crosses itself, so it cannot be triangulated.");
    ring.splice(flat, 1);
  }
  const [a, b, c] = ring as [Point, Point, Point];
  return area(a, b, c) > TOLERANCE ? [...triangles, [a, b, c]] : triangles;
}

function bridge(ring: Point[], hole: ReadonlyArray<Point>, edges: ReadonlyArray<Edge>, inMaterial: (point: Point) => boolean): Point[] {
  let best: { ringAt: number; holeAt: number; length: number } | undefined;
  ring.forEach((from, ringAt) => {
    hole.forEach((to, holeAt) => {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (best && length >= best.length) return;
      if (edges.some(([a, b]) => crosses(from, to, a, b))) return;
      if (!inMaterial([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2])) return;
      best = { ringAt, holeAt, length };
    });
  });
  if (!best) throw new Error("A hole cannot be joined to the outline.");
  const { ringAt, holeAt } = best;
  return [...ring.slice(0, ringAt + 1), ...hole.slice(holeAt), ...hole.slice(0, holeAt + 1), ...ring.slice(ringAt)];
}

function counterClockwise(points: Point[]): Point[] {
  return signedArea(points) > 0 ? points : [...points].reverse();
}

function signedArea(points: ReadonlyArray<Point>): number {
  return edgesOf(points).reduce((sum, [[x0, y0], [x1, y1]]) => sum + (x0 * y1 - x1 * y0) / 2, 0);
}

function edgesOf(points: ReadonlyArray<Point>): Edge[] {
  return points.map((point, i) => [point, points[(i + 1) % points.length]!]);
}

// Twice the signed area of a, b, c: positive when they turn counter-clockwise.
function area([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function same([ax, ay]: Point, [bx, by]: Point): boolean {
  return Math.abs(ax - bx) < TOLERANCE && Math.abs(ay - by) < TOLERANCE;
}

function inside(point: Point, a: Point, b: Point, c: Point): boolean {
  if (same(point, a) || same(point, b) || same(point, c)) return false;
  return area(a, b, point) > TOLERANCE && area(b, c, point) > TOLERANCE && area(c, a, point) > TOLERANCE;
}

// Touching at an end does not count as crossing.
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  return area(a, b, c) * area(a, b, d) < -TOLERANCE && area(c, d, a) * area(c, d, b) < -TOLERANCE;
}

function contains(loop: ReadonlyArray<Point>, [x, y]: Point): boolean {
  return edgesOf(loop).reduce(
    (odd, [[x0, y0], [x1, y1]]) => (y0 > y !== y1 > y && x < x0 + ((y - y0) * (x1 - x0)) / (y1 - y0) ? !odd : odd),
    false,
  );
}
