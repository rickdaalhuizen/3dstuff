import type { Corner } from "./shape.js";

type Point = [x: number, y: number];

const STEPS = 8;
const TOLERANCE = 1e-6;

export function rounded(corners: ReadonlyArray<Corner>): Point[] {
  const at = (index: number) => corners[(index + corners.length) % corners.length]!;
  const arcs = corners.map(([x, y, radius], i) => {
    if (!radius) return { reach: 0, points: [[x, y]] satisfies Point[] };
    const [ux, uy] = direction(x, y, at(i - 1));
    const [vx, vy] = direction(x, y, at(i + 1));
    const angle = Math.acos(Math.min(1, Math.max(-1, ux * vx + uy * vy)));
    if (Math.sin(angle) < TOLERANCE)
      throw new Error(`Corner ${i} has a radius but its edges make no corner.`);
    const turn = ux * vy < uy * vx ? 1 : -1;
    const centreX = x + ((ux + vx) * radius) / Math.sin(angle);
    const centreY = y + ((uy + vy) * radius) / Math.sin(angle);
    const start = Math.atan2(ux * turn, -uy * turn);
    const points = Array.from({ length: STEPS + 1 }, (_, step): Point => {
      const along = start + (turn * (Math.PI - angle) * step) / STEPS;
      return [centreX + radius * Math.cos(along), centreY + radius * Math.sin(along)];
    });
    return { reach: radius / Math.tan(angle / 2), points };
  });
  arcs.forEach((arc, i) => {
    const [x0, y0] = at(i);
    const [x1, y1] = at(i + 1);
    const next = arcs[(i + 1) % arcs.length]!;

    if (arc.reach + next.reach > Math.hypot(x1 - x0, y1 - y0) + TOLERANCE) {
      throw new Error(
        `The radii at corners ${i} and ${(i + 1) % arcs.length} do not fit on the edge between them.`,
      );
    }
  });
  const points = arcs.flatMap((arc) => arc.points.map(([x, y]): Point => [round(x), round(y)]));
  // Two arcs that meet on an edge share a point.
  return points.filter(([x, y], i) => {
    const [previousX, previousY] = points[(i + points.length - 1) % points.length]!;
    return Math.hypot(x - previousX, y - previousY) > TOLERANCE;
  });
}

function direction(x: number, y: number, [toX, toY]: Corner): Point {
  const length = Math.hypot(toX - x, toY - y);
  if (length < TOLERANCE) throw new Error(`Two corners in a row lie at ${x}, ${y}.`);
  return [(toX - x) / length, (toY - y) / length];
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
