// One flat color lit by a fixed key light and ambient term. Entry points: vs, fs.
// Uniform buffer: mat4x4f viewProjection, vec4f color (sRGB, 0 to 1). Vertex: position, normal.
export const litColor = /* wgsl */ `
struct Uniforms {
  viewProjection: mat4x4f,
  color: vec4f,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
}

@vertex fn vs(@location(0) position: vec3f, @location(1) normal: vec3f) -> Vertex {
  return Vertex(uniforms.viewProjection * vec4f(position, 1), normal);
}

@fragment fn fs(vertex: Vertex) -> @location(0) vec4f {
  let base = pow(uniforms.color.rgb, vec3f(2.2));
  let key = max(dot(normalize(vertex.normal), normalize(vec3f(-0.5, -0.6, 0.6))), 0);
  return vec4f(pow(base * (0.45 + 0.7 * key), vec3f(1 / 2.2)), 1);
}
`;
