import type { Vec3 } from "./camera.js";

// `radius` rounds the corner with an arc that touches both edges. In a revolve profile, x is the distance from the axis.
export type Corner = readonly [x: number, y: number, radius?: number];

// Degrees about x, then y, then z, then a move.
export type Placement = {
  readonly position: Vec3;
  readonly rotation: Vec3;
};

export type Revolve = {
  readonly kind: "revolve";
  readonly profile: readonly Corner[];
  readonly joinRadius?: number;
  readonly placements: readonly Placement[];
};

export type Extrude = {
  readonly kind: "extrude";
  readonly outline: readonly Corner[];
  readonly holes?: readonly (readonly Corner[])[];
  readonly depth: number;
  readonly edgeRadius?: number;
  readonly joinRadius?: number;
  readonly placements: readonly Placement[];
};

export type Shape = Revolve | Extrude;
