export type Vec3 = readonly [number, number, number];

// Z is up, so the camera cannot look straight down.
export class PerspectiveCamera {
  position: Vec3 = [0, -500, 0];
  target: Vec3 = [0, 0, 0];

  constructor(
    public fov = 50,
    public near = 1,
    public far = 10000,
  ) {}
}

function normalize([x, y, z]: Vec3): Vec3 {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function viewProjection(
  { position: eye, target, fov, near, far }: PerspectiveCamera,
  aspect: number,
): Float32Array<ArrayBuffer> {
  const focal = 1 / Math.tan((fov * Math.PI) / 360);
  const back = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const right = normalize(cross([0, 0, 1], back));
  const up = cross(back, right);
  const x = focal / aspect;
  const depth = far / (near - far);

  const rows = [
    [x * right[0], x * right[1], x * right[2], -x * dot(right, eye)],
    [focal * up[0], focal * up[1], focal * up[2], -focal * dot(up, eye)],
    [depth * back[0], depth * back[1], depth * back[2], depth * (near - dot(back, eye))],
    [-back[0], -back[1], -back[2], dot(back, eye)],
  ] as const;

  return new Float32Array([0, 1, 2, 3].flatMap((column) => rows.map((row) => row[column]!)));
}
