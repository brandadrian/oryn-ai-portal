// City data and content of the year that is played, available after loadCity(year)
import type { DistrictIndex } from '../../../domain/city/district-map';
import type { MeasuredTree } from '../../../world/city/trees';
import type { MeasuredHouse, MeasuredWall } from '../../../world/places/old-town/measured-city';
import type { YearContent, CityYear } from '../../../years/city-year';

type Place = [x: number, z: number];

/** Road from OpenStreetMap */
export type MeasuredRoad = [id: string, points: Place[], building: string | null, kind: string, name: string];

/** What stands in city.json */
interface CityFile {
  /** West, east, north and south edge */
  area: readonly [number, number, number, number];
  /** Distance and number of the measured heights */
  step: number;
  nx: number;
  nz: number;
  houses: MeasuredHouse[];
  /** The triangles of all walls follow after this many of roofs */
  roofs: number;
  trees: MeasuredTree[];
  lights: Place[];
  hanging: Place[];
  fountains: Place[];
  /** Walls of Oberer Graben that are drawn by hand, by house */
  graben: Record<string, MeasuredWall[]>;
}

/** Address and shops by house number, and the kind of every shop */
export type HouseNames = Record<string, string[] | undefined> & { kinds: Record<string, number> };

/** All footprints as one value per pixel */
export interface Footprints {
  grid: Uint8Array;
  w: number;
  h: number;
}

export interface MeasuredCity extends CityFile {
  names: HouseNames;
  terrain: Float32Array;
  /** Corners of all triangles, nine numbers per triangle in fiftieths of a metre */
  shapes: Int16Array;
  foot: Footprints;
  index: DistrictIndex;
  /** Coarse ground for the horizon */
  far: Int16Array;
}

export let content: Required<YearContent>;
export let dataFolder: string;
export let data: MeasuredRoad[];
export let measured: MeasuredCity;

async function load(path: string): Promise<Response> {
  const response = await fetch(dataFolder + path);
  if (!response.ok) throw new Error(`${response.status} ${path}`);
  return response;
}

const loadJson = async <Content>(path: string): Promise<Content> =>
  (await (await load(path)).json()) as Content;
const loadBytes = async (path: string): Promise<ArrayBuffer> => (await load(path)).arrayBuffer();

async function loadFootprints(path: string): Promise<Footprints> {
  const image = await createImageBitmap(await (await load(path)).blob());
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error(`No canvas for ${path}`);
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, image.width, image.height).data;
  const grid = new Uint8Array(image.width * image.height);
  for (let i = 0; i < grid.length; i++) grid[i] = Number((pixels[i * 4] ?? 0) > 127);
  return { grid, w: image.width, h: image.height };
}

/** `onFile` is called after each file of the city with the number of loaded and of all files. */
export async function loadCity(
  year: CityYear,
  onFile: (loaded: number, total: number) => void,
): Promise<void> {
  // A part is only set up in a year whose content names it
  content = year.content as Required<YearContent>;
  dataFolder = year.dataFolder;
  let total = 0;
  let loaded = 0;
  const counted = <File>(file: Promise<File>): Promise<File> => {
    total++;
    return file.then((content) => {
      onFile(++loaded, total);
      return content;
    });
  };
  const [oldTown, city, names, terrain, shapes, foot, index, far, kinds] = await Promise.all([
    counted(loadJson<{ buildings_roads: MeasuredRoad[] }>('old-town.json')),
    counted(loadJson<CityFile>('city.json')),
    counted(loadJson<HouseNames>('houses.json')),
    counted(loadBytes('terrain.bin')),
    counted(loadBytes('buildings.bin')),
    counted(loadFootprints('footprints.png')),
    counted(loadJson<DistrictIndex>('tiles/index.json')),
    counted(loadBytes('tiles/far.bin')),
    counted(loadJson<Record<string, number>>('shop-kinds.json')),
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
