import { extrude } from "./extrude.js";
import { revolve } from "./revolve.js";
import type { Vec3 } from "./camera.js";
import type { Placement, Shape } from "./shape.js";

export class BufferGeometry {
  // Interleaved position and normal, three floats each, as a list of triangles.
  constructor(readonly vertices: Float32Array<ArrayBuffer>) {}
}

// `edgeRadius` and `joinRadius` are not built yet.
export function geometryOf(shape: Shape): BufferGeometry {
  switch (shape.kind) {
    case "extrude":
      return new BufferGeometry(place(extrude(shape.outline, shape.holes ?? [], shape.depth), shape.placements));
    case "revolve":
      return new BufferGeometry(place(revolve(shape.profile), shape.placements));
  }
}

function place(vertices: Float32Array<ArrayBuffer>, placements: ReadonlyArray<Placement>): Float32Array<ArrayBuffer> {
  const placed = new Float32Array(vertices.length * placements.length);
  placements.forEach(({ position, rotation }, copy) => {
    const [rx, ry, rz] = rotation.map((degrees) => (degrees * Math.PI) / 180) as [number, number, number];
    const [cx, cy, cz] = [Math.cos(rx), Math.cos(ry), Math.cos(rz)];
    const [sx, sy, sz] = [Math.sin(rx), Math.sin(ry), Math.sin(rz)];
    const turn = ([x, y, z]: Vec3): Vec3 => {
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      const x2 = x * cy + z1 * sy;
      return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, -x * sy + z1 * cy];
    };
    for (let at = 0; at < vertices.length; at += 6) {
      const [x, y, z] = turn([vertices[at]!, vertices[at + 1]!, vertices[at + 2]!]);
      const offset = copy * vertices.length + at;
      placed.set([x + position[0], y + position[1], z + position[2]], offset);
      placed.set(turn([vertices[at + 3]!, vertices[at + 4]!, vertices[at + 5]!]), offset + 3);
    }
  });
  return placed;
}
