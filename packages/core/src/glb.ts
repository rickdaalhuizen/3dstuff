import { BufferGeometry } from "./geometry.js";

const MAGIC = 0x46546c67; // "glTF"
const ARRAYS = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array } as const;

type Gltf = {
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number }[];
  bufferViews: { byteOffset?: number; byteStride?: number }[];
  meshes: { primitives: { attributes: { POSITION: number; NORMAL: number }; indices: number }[] }[];
};

// Reads the one indexed mesh that `bob eval --out` writes. glTF is Y up: (x, y, z) becomes (x, -z, y) to match Z up.
export async function loadGlb(url: URL | string): Promise<BufferGeometry> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}.`);
  const data = await response.arrayBuffer();
  const view = new DataView(data);
  if (view.getUint32(0, true) !== MAGIC) throw new Error(`${url} is not a GLB file.`);

  const jsonLength = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, jsonLength))) as Gltf;
  const binary = data.slice(20 + jsonLength + 8);
  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
  if (primitives.length !== 1) throw new Error(`${url} must hold exactly one primitive.`);
  const { attributes, indices: indexAccessor } = primitives[0]!;

  const read = (index: number, size: number) => {
    const { bufferView, byteOffset = 0, componentType, count } = gltf.accessors[index]!;
    const { byteOffset: start = 0, byteStride } = gltf.bufferViews[bufferView]!;
    const TypedArray = ARRAYS[componentType as keyof typeof ARRAYS];
    if (!TypedArray || byteStride) throw new Error(`Accessor ${index} of ${url} must be packed numbers.`);
    return new TypedArray(binary, start + byteOffset, count * size);
  };
  const positions = read(attributes.POSITION, 3);
  const normals = read(attributes.NORMAL, 3);
  const indices = read(indexAccessor, 1);
  if (!(positions instanceof Float32Array && normals instanceof Float32Array)) throw new Error(`${url} must hold float positions and normals.`);

  const vertices = new Float32Array(indices.length * 6);
  indices.forEach((vertex, corner) => {
    const at = vertex * 3;
    vertices.set([positions[at]!, -positions[at + 2]!, positions[at + 1]!], corner * 6);
    vertices.set([normals[at]!, -normals[at + 2]!, normals[at + 1]!], corner * 6 + 3);
  });
  return new BufferGeometry(vertices);
}
