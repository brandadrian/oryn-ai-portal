// City data and content of the year that is played, available after loadCity(year)
export let content;
export let dataFolder;
export let data;
export let measured;

async function load(path, kind) {
  const response = await fetch(dataFolder + path);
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

export async function loadCity(year) {
  ({ content, dataFolder } = year);
  const [oldTown, city, names, terrain, shapes, foot, index, far, kinds] = await Promise.all([
    load('old-town.json', 'json'),
    load('city.json', 'json'),
    load('houses.json', 'json'),
    load('terrain.bin', 'arrayBuffer'),
    load('buildings.bin', 'arrayBuffer'),
    load('footprints.png', 'blob').then(readFootprints),
    load('tiles/index.json', 'json'),
    load('tiles/far.bin', 'arrayBuffer'),
    load('shop-kinds.json', 'json'),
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
