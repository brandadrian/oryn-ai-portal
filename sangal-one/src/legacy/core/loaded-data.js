// City data and content files, available after loadCity()
import mustard from '../../content/mustard.json';
import voices from '../../content/voices.json';
import scooters from '../../content/scooters.json';
import multergasse from '../../content/multergasse.json';
import neumarkt from '../../content/neumarkt.json';
import phone from '../../content/phone.json';

export const content = { mustard, voices, scooters, multergasse, neumarkt, phone };
export let data;
export let measured;

async function load(path, kind) {
  const response = await fetch('data/' + path);
  if (!response.ok) throw new Error(`${response.status} ${path}`);
  return response[kind]();
}

// The picture of all footprints as one value per pixel
async function readFootprints(blob) {
  const image = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, image.width, image.height).data;
  const grid = new Uint8Array(image.width * image.height);
  for (let i = 0; i < grid.length; i++) grid[i] = pixels[i * 4] > 127;
  return { grid, w: image.width, h: image.height };
}

export async function loadCity() {
  const [oldTown, city, names, terrain, shapes, foot, index, far, kinds] = await Promise.all([
    load('city.json', 'json'),
    load('2027/city.json', 'json'),
    load('2027/houses.json', 'json'),
    load('2027/terrain.bin', 'arrayBuffer'),
    load('2027/buildings.bin', 'arrayBuffer'),
    load('2027/footprints.png', 'blob').then(readFootprints),
    load('2027/tiles/index.json', 'json'),
    load('2027/tiles/far.bin', 'arrayBuffer'),
    load('2027/shop-kinds.json', 'json'),
  ]);
  data = oldTown.buildings_roads;
  names.kinds = { ...kinds, ...names.kinds };
  measured = {
    ...city,
    names,
    terrain: new Float32Array(terrain),
    shapes: new Int16Array(shapes),
    foot,
    index,
    far: new Int16Array(far),
  };
}
