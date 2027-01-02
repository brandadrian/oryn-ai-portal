import type { Page } from '@playwright/test';

export interface MemoryUse {
  textures: number;
  buffers: number;
  canvases: number;
  scripts: number;
  total: number;
}

interface Meter {
  textures: Map<WebGLTexture, number>;
  buffers: Map<WebGLBuffer, number>;
  canvases: WeakRef<HTMLCanvasElement>[];
}

declare global {
  interface Window {
    memoryMeter: Meter;
  }
}

/** Counts what the page gives to the graphics card. Must run before the game starts. */
export async function watchMemory(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const meter: Meter = { textures: new Map(), buffers: new Map(), canvases: [] };
    window.memoryMeter = meter;
    const gl = WebGL2RenderingContext.prototype;
    type GlMethod = 'texStorage2D' | 'deleteTexture' | 'bufferData' | 'deleteBuffer';

    const after = (name: GlMethod, count: (context: WebGL2RenderingContext, values: unknown[]) => void) => {
      const original = Reflect.get(gl, name) as (...values: unknown[]) => void;
      Object.assign(gl, {
        [name](this: WebGL2RenderingContext, ...values: unknown[]) {
          original.apply(this, values);
          count(this, values);
        },
      });
    };
    const bytesPerPixel = (gl: WebGL2RenderingContext, format: unknown) =>
      ({ [gl.R8]: 1, [gl.RG8]: 2, [gl.RGBA16F]: 8, [gl.RGBA32F]: 16 })[format as number] ?? 4;

    after('texStorage2D', (context, [target, levels, format, width, height]) => {
      const binding =
        target === context.TEXTURE_2D ? context.TEXTURE_BINDING_2D : context.TEXTURE_BINDING_CUBE_MAP;
      const texture = context.getParameter(binding) as WebGLTexture;
      let bytes = 0;
      for (let level = 0; level < (levels as number); level++)
        bytes += ((width as number) >> level || 1) * ((height as number) >> level || 1);
      meter.textures.set(texture, bytes * bytesPerPixel(context, format));
    });
    after('deleteTexture', (_, [texture]) => meter.textures.delete(texture as WebGLTexture));
    after('bufferData', (context, [target, content]) => {
      const binding =
        target === context.ARRAY_BUFFER ? context.ARRAY_BUFFER_BINDING : context.ELEMENT_ARRAY_BUFFER_BINDING;
      const buffer = context.getParameter(binding) as WebGLBuffer | null;
      if (buffer)
        meter.buffers.set(
          buffer,
          typeof content === 'number' ? content : (content as ArrayBuffer).byteLength,
        );
    });
    after('deleteBuffer', (_, [buffer]) => meter.buffers.delete(buffer as WebGLBuffer));

    const createElement = document.createElement.bind(document);
    document.createElement = (name: string, options?: ElementCreationOptions) => {
      const element = createElement(name, options);
      if (element instanceof HTMLCanvasElement) meter.canvases.push(new WeakRef(element));
      return element;
    };
  });
}

/** Memory in use after a clean-up, in MB. Every painted canvas counts with four bytes per pixel. */
export function readMemory(page: Page): Promise<MemoryUse> {
  return page.evaluate(async () => {
    for (let i = 0; i < 3; i++) {
      window.gc();
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);
    const { textures, buffers, canvases } = window.memoryMeter;
    const canvasBytes = canvases.map((reference) => {
      const canvas = reference.deref();
      return canvas ? canvas.width * canvas.height * 4 : 0;
    });
    const { usedJSHeapSize } = (performance as unknown as { memory: { usedJSHeapSize: number } }).memory;
    const inMegabytes = (bytes: number) => Math.round(bytes / 1024 ** 2);
    const use = {
      textures: inMegabytes(sum(textures.values())),
      buffers: inMegabytes(sum(buffers.values())),
      canvases: inMegabytes(sum(canvasBytes)),
      scripts: inMegabytes(usedJSHeapSize),
    };
    return { ...use, total: sum(Object.values(use)) };
  });
}
