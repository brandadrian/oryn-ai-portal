import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { expect, test, vi } from 'vitest';
import type { ModelsContent } from '../../src/content/schemas/models';
import { ModelLibrary, type ModelFiles } from '../../src/world/models/model-library';

const content: ModelsContent = {
  models: [{ id: 'box', file: 'assets/models/2027/box.glb' }],
  looks: [
    { id: 'red', model: 'box', picture: 'assets/models/2027/red.webp' },
    { id: 'blue', model: 'box', picture: 'assets/models/2027/blue.webp' },
  ],
};

function files(): ModelFiles {
  const shape = new Group();
  for (const name of ['body', 'glass-front']) {
    const mesh = new Mesh(new BoxGeometry());
    mesh.name = name;
    shape.add(mesh);
  }
  return {
    shape: vi.fn(() => Promise.resolve(shape)),
    picture: vi.fn(() => Promise.resolve({ width: 16, height: 16 } as HTMLImageElement)),
  };
}

const materialsOf = (look: { children: unknown[] } | null) =>
  (look?.children as Mesh<BoxGeometry, MeshStandardMaterial>[]).map((mesh) => mesh.material);

test('two looks of one shape load it once, and glass stays see-through', async () => {
  const source = files();
  const library = new ModelLibrary(content, { maxWidthOf: () => 1024, sharp: 4 }, source);
  const [red, again, blue] = await Promise.all(['red', 'red', 'blue'].map((id) => library.create(id)));
  expect(source.shape).toHaveBeenCalledTimes(1);
  expect(source.picture).toHaveBeenCalledTimes(2);
  expect(red).not.toBe(again);
  const [body, glass] = materialsOf(red ?? null);
  expect(materialsOf(again ?? null)[0]).toBe(body);
  expect(materialsOf(blue ?? null)[0]).not.toBe(body);
  expect(body?.map).toBeTruthy();
  expect(glass?.transparent).toBe(true);
});

test('a missing file or an unknown look gives nothing, so that the former shape stays', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const source = { ...files(), shape: () => Promise.reject(new Error('404')) };
  const library = new ModelLibrary(content, { maxWidthOf: () => 1024, sharp: 4 }, source);
  expect(await library.create('red')).toBeNull();
  expect(await library.create('green')).toBeNull();
  warn.mockRestore();
});
