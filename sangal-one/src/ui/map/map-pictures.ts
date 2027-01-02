import type { Area } from '../../domain/map/area';
import { SHEET_SIZE_M, visibleSheets } from '../../domain/map/map-sheets';

/** From near by at most twelve sheets are visible at the same time. Each needs 4 MB, so older ones go. */
const MAX_SHEETS = 16;
const WHOLE_CITY = 'map_all';

/** Pictures of the city from above: one of everything, and from near by sheets of 1000 m. */
export class MapPictures {
  readonly #folder: string;
  readonly #city: Area;
  readonly #onLoad: () => void;
  readonly #pictures = new Map<string, HTMLImageElement>();

  constructor(folder: string, city: Area, onLoad: () => void) {
    this.#folder = folder;
    this.#city = city;
    this.#onLoad = onLoad;
  }

  /** The canvas has to be set up so that one unit is one metre. */
  draw(context: CanvasRenderingContext2D, visible: Area, scale: number): void {
    const { west, east, north, south } = this.#city;
    const whole = this.#picture(WHOLE_CITY);
    if (whole.naturalWidth) context.drawImage(whole, west, north, east - west, south - north);
    for (const sheet of visibleSheets(this.#city, visible, scale)) {
      const picture = this.#picture(sheet.name);
      if (picture.naturalWidth)
        context.drawImage(picture, sheet.west, sheet.north, SHEET_SIZE_M, SHEET_SIZE_M);
    }
  }

  #picture(name: string): HTMLImageElement {
    const known = this.#pictures.get(name);
    if (known) return known;
    const picture = new Image();
    picture.src = `${this.#folder}${name}.webp`;
    picture.addEventListener('load', this.#onLoad);
    this.#pictures.set(name, picture);
    const sheets = [...this.#pictures.keys()].filter((key) => key !== WHOLE_CITY);
    if (sheets[0] !== undefined && sheets.length > MAX_SHEETS) this.#pictures.delete(sheets[0]);
    return picture;
  }
}
