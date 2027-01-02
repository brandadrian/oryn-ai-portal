import { DoubleSide, MeshBasicMaterial, type Texture } from 'three';
import type { DepartureContent, SignContent } from '../../../content/schemas/underpasses';
import { paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';

const SIGN_BLUE = '#25348a';
const EXIT_GREEN = '#12804a';
const STATION_RED = '#d8232a';

/** Paints every sign once, signs with the same text share their material. */
export class SignPictures {
  readonly #departures: readonly DepartureContent[];
  readonly #materials = new Map<string, MeshBasicMaterial>();

  constructor(departures: readonly DepartureContent[]) {
    this.#departures = departures;
  }

  sign(sign: SignContent): MeshBasicMaterial {
    return this.#once(JSON.stringify(sign), () => paintSign(sign));
  }

  clock(): MeshBasicMaterial {
    return this.#once('clock', paintClock);
  }

  departureBoard(): MeshBasicMaterial {
    return this.#once('departures', () => paintDepartures(this.#departures));
  }

  #once(key: string, paint: () => Texture): MeshBasicMaterial {
    let material = this.#materials.get(key);
    if (!material) {
      const map = paint();
      map.anisotropy = 8;
      material = new MeshBasicMaterial({ side: DoubleSide, map });
      this.#materials.set(key, material);
    }
    return material;
  }
}

const paintSign = ({ left, right, isExit }: SignContent): Texture =>
  paintTexture(1024, 128, (context, fill) => {
    fill(0, 0, 1024, 128, isExit ? EXIT_GREEN : SIGN_BLUE);
    context.fillStyle = '#fff';
    context.font = 'bold 76px Arial';
    context.textBaseline = 'middle';
    context.fillText(left, 34, 68, right ? 560 : 950);
    if (!right) return;
    context.textAlign = 'right';
    context.fillText(right, 990, 68, 400);
  });

function paintDisc(context: Context, y: number, radius: number, color: string): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(0, y, radius, 0, 7);
  context.fill();
}

/** Station clock that always shows the same time. */
const paintClock = (): Texture =>
  paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#3c4043');
    context.translate(128, 128);
    paintDisc(context, 0, 122, '#fff');
    for (let minute = 0; minute < 60; minute++) {
      if (minute % 5) fill(-2, -112, 4, 10, '#111');
      else fill(-5, -112, 10, 30, '#111');
      context.rotate(Math.PI / 30);
    }
    // Hour, minute and second hand, each turned on from the one before
    context.rotate(5.25);
    fill(-7, -72, 14, 98, '#111');
    context.rotate(-4.2);
    fill(-5, -104, 10, 130, '#111');
    context.rotate(2.6);
    fill(-2, -74, 4, 108, STATION_RED);
    paintDisc(context, -74, 13, STATION_RED);
  });

const paintDepartures = (departures: readonly DepartureContent[]): Texture =>
  paintTexture(1024, 512, (context, fill) => {
    fill(0, 0, 1024, 512, '#14255e');
    context.fillStyle = '#fff';
    context.font = 'bold 46px Arial';
    context.fillText('Abfahrt', 30, 58);
    context.font = 'bold 32px Arial';
    departures.forEach((departure, row) => {
      paintDeparture(context, fill, departure, row);
    });
  });

function paintDeparture(context: Context, fill: Fill, departure: DepartureContent, row: number): void {
  const y = 124 + row * 56;
  if (row % 2 === 0) fill(0, y - 40, 1024, 56, '#1d3178');
  context.fillStyle = '#ffe14a';
  context.fillText(departure.time, 30, y);
  fill(150, y - 30, 84, 38, row % 3 ? '#3f63c0' : STATION_RED);
  context.fillStyle = '#fff';
  context.fillText(departure.line, 158, y, 70);
  context.fillText(departure.destinations, 258, y, 620);
  context.fillText(departure.track, 950, y);
}
