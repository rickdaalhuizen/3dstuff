import { litColor } from "@3dstuff/shaders";
import { PerspectiveCamera, viewProjection } from "./camera.js";
import type { Mesh } from "./mesh.js";

const SAMPLES = 4;

interface Gpu {
  device: GPUDevice;
  context: GPUCanvasContext;
  format: GPUTextureFormat;
  pipeline: GPURenderPipeline;
}

interface MeshBuffers {
  vertices: GPUBuffer;
  uniforms: GPUBuffer;
  bindGroup: GPUBindGroup;
}

interface Attachments {
  msaa: GPUTexture;
  depth: GPUTexture;
}

export class Renderer {
  readonly domElement: HTMLCanvasElement;
  camera = new PerspectiveCamera();

  #gpu: Gpu | undefined;
  #meshes = new Set<Mesh>();
  #buffers = new WeakMap<Mesh, MeshBuffers>();
  #attachments: Attachments | undefined;

  // CSS must set the size of the canvas: the renderer sets its pixel size to match.
  constructor({ canvas = document.createElement("canvas") }: { canvas?: HTMLCanvasElement } = {}) {
    this.domElement = canvas;
  }

  add(mesh: Mesh): void {
    this.#meshes.add(mesh);
    if (this.#gpu) this.render();
  }

  render(): void {
    const gpu = this.#gpu;
    if (!gpu) throw new Error("Await renderer.init() before rendering.");
    const { device } = gpu;
    const { msaa, depth } = this.#resize(gpu);
    const matrix = viewProjection(this.camera, msaa.width / msaa.height);

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: msaa.createView(), resolveTarget: gpu.context.getCurrentTexture().createView(), loadOp: "clear", storeOp: "discard" }],
      depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard" },
    });
    pass.setPipeline(gpu.pipeline);
    for (const mesh of this.#meshes) {
      const { vertices, uniforms, bindGroup } = this.#buffersFor(gpu, mesh);
      device.queue.writeBuffer(uniforms, 0, matrix);
      pass.setBindGroup(0, bindGroup);
      pass.setVertexBuffer(0, vertices);
      pass.draw(mesh.geometry.vertices.length / 6);
    }
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  async init(): Promise<void> {
    if (this.#gpu) return;
    const adapter = await navigator.gpu?.requestAdapter();
    const context = this.domElement.getContext("webgpu");
    if (!adapter || !context) throw new Error("This page needs WebGPU, which this browser does not provide.");
    const device = await adapter.requestDevice();
    device.addEventListener("uncapturederror", (event) => console.error(event.error.message));

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "premultiplied" });

    const module = device.createShaderModule({ code: litColor });
    const pipeline = device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module,
        buffers: [{
          arrayStride: 24,
          attributes: [
            { shaderLocation: 0, offset: 0, format: "float32x3" },
            { shaderLocation: 1, offset: 12, format: "float32x3" },
          ],
        }],
      },
      fragment: { module, targets: [{ format }] },
      depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" },
      multisample: { count: SAMPLES },
    });

    this.#gpu = { device, context, format, pipeline };
    // Fires once on observe, which draws the first frame.
    new ResizeObserver(() => this.render()).observe(this.domElement);
  }

  #resize({ device, format }: Gpu): Attachments {
    const width = Math.max(1, Math.round(this.domElement.clientWidth * devicePixelRatio));
    const height = Math.max(1, Math.round(this.domElement.clientHeight * devicePixelRatio));
    const current = this.#attachments;
    if (current?.msaa.width === width && current.msaa.height === height) return current;
    current?.msaa.destroy();
    current?.depth.destroy();
    this.domElement.width = width;
    this.domElement.height = height;
    const attachment = { size: [width, height], sampleCount: SAMPLES, usage: GPUTextureUsage.RENDER_ATTACHMENT };
    this.#attachments = {
      msaa: device.createTexture({ ...attachment, format }),
      depth: device.createTexture({ ...attachment, format: "depth24plus" }),
    };
    return this.#attachments;
  }

  #buffersFor({ device, pipeline }: Gpu, mesh: Mesh): MeshBuffers {
    const existing = this.#buffers.get(mesh);
    if (existing) return existing;
    const { geometry, material } = mesh;
    const vertices = device.createBuffer({ size: geometry.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(vertices, 0, geometry.vertices);
    // mat4x4f viewProjection (64 bytes), then vec4f color.
    const uniforms = device.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const channels = [16, 8, 0].map((shift) => ((material.color >> shift) & 0xff) / 255);
    device.queue.writeBuffer(uniforms, 64, new Float32Array([...channels, 1]));
    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniforms } }],
    });
    const buffers = { vertices, uniforms, bindGroup };
    this.#buffers.set(mesh, buffers);
    return buffers;
  }
}
