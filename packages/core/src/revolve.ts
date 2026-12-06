import { rounded } from "./corners.js";
import type { Corner } from "./shape.js";

const SLICES = 96;
const TOLERANCE = 1e-6;

export function revolve(corners: ReadonlyArray<Corner>): Float32Array<ArrayBuffer> {
  // An arc there would leave the axis and drill a pit into the solid.
  const onAxis = corners.findIndex(([x, , radius]) => radius && Math.abs(x) < TOLERANCE);
  if (onAxis !== -1) throw new Error(`Corner ${onAxis} of the profile lies on the axis, so it cannot be rounded.`);
  const profile = rounded(corners);
  const data: number[] = [];
  profile.slice(1).forEach(([r1, z1], i) => {
    const [r0, z0] = profile[i]!;
    const length = Math.hypot(r1 - r0, z1 - z0);
    const radial = (z1 - z0) / length;
    const up = (r0 - r1) / length;
    const vertex = (r: number, z: number, step: number) => {
      const angle = (step * 2 * Math.PI) / SLICES;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      data.push(r * cos, r * sin, z, radial * cos, radial * sin, up);
    };
    for (let slice = 0; slice < SLICES; slice++) {
      vertex(r0, z0, slice);
      vertex(r0, z0, slice + 1);
      vertex(r1, z1, slice + 1);
      vertex(r0, z0, slice);
      vertex(r1, z1, slice + 1);
      vertex(r1, z1, slice);
    }
  });
  return new Float32Array(data);
}
