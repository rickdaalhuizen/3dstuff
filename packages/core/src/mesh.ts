import type { BufferGeometry } from "./geometry.js";
import type { MeshLambertMaterial } from "./material.js";

export class Mesh {
  constructor(
    readonly geometry: BufferGeometry,
    readonly material: MeshLambertMaterial,
  ) {}
}
