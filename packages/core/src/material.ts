export class MeshLambertMaterial {
  // sRGB hex, such as 0xff0000.
  readonly color: number;

  constructor({ color }: { color: number }) {
    this.color = color;
  }
}
