import { LabelSpace } from '../../domain/map/label-space';
import type { CanvasPoint, MapView } from '../../domain/map/map-view';
import type { Spot } from '../../domain/search/place-search';
import type { Point } from '../../shared/geometry';
import type { MapPictures } from './map-pictures';

/** Name of a part of the city: name, kind, x, z */
export type CityPart = readonly [name: string, kind: string, x: number, z: number];

export interface CityMapSettings {
  view: MapView;
  pictures: MapPictures;
  hotspots: readonly Spot[];
  parts: readonly CityPart[];
  help: string;
  /** Larger text and signs on phones */
  enlargement: number;
}

export interface MapScene {
  player: Point & { angle: number };
  /** The parked car, null while somebody drives */
  car: Point | null;
  /** Where the running mission leads */
  goal: Point | null;
}

const MIN_SCALE_FOR_HOTSPOTS = 0.45;
const MIN_SCALE_FOR_SMALL_PARTS = 0.35;
const FULL_CIRCLE = 7;
const ARROW: readonly (readonly [x: number, y: number])[] = [
  [0, -10],
  [7, 8],
  [0, 5],
  [-7, 8],
];

/** Draws the large map: the city from above, names, hotspots, the player and the car. */
export class CityMap {
  readonly #settings: CityMapSettings;

  constructor(settings: CityMapSettings) {
    this.#settings = settings;
  }

  draw(canvas: HTMLCanvasElement, { player, car, goal }: MapScene): void {
    const context = canvas.getContext('2d');
    if (!context) return;
    this.#drawCity(context);
    this.#drawNames(context);
    if (car) drawDot(context, this.#settings.view.positionOf(car, canvas), 4.5, '#6bd8ff');
    if (goal) this.#drawGoal(context, goal);
    this.#drawPlayer(context, player);
    this.#drawHelp(context);
  }

  #drawCity(context: CanvasRenderingContext2D): void {
    const { view, pictures } = this.#settings;
    const { width, height } = context.canvas;
    context.fillStyle = '#293940';
    context.fillRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(view.scale, view.scale);
    context.translate(-view.x, -view.z);
    pictures.draw(context, view.visibleArea(context.canvas), view.scale);
    context.restore();
  }

  #drawNames(context: CanvasRenderingContext2D): void {
    const { view, hotspots, parts, enlargement } = this.#settings;
    const space = new LabelSpace(context.canvas);
    const write = (text: string, at: CanvasPoint, size: number, color: string) => {
      const height = size * enlargement;
      context.font = `bold ${height}px Arial`;
      if (!space.take(at, context.measureText(text).width / 2 + 4, height)) return;
      context.fillStyle = color;
      context.fillText(text, at.x, at.y);
    };
    context.textAlign = 'center';
    context.shadowColor = '#000';
    context.shadowBlur = 4;
    if (view.scale > MIN_SCALE_FOR_HOTSPOTS) {
      for (const spot of hotspots) {
        const at = view.positionOf(spot, context.canvas);
        drawDot(context, at, 3.5 * enlargement, '#cafa76');
        write(spot.name, { x: at.x, y: at.y - 8 }, 12, '#e9f6d2');
      }
    }
    for (const [name, kind, x, z] of parts) {
      const isLarge = kind === 'suburb';
      if (!isLarge && view.scale <= MIN_SCALE_FOR_SMALL_PARTS) continue;
      write(name, view.positionOf({ x, z }, context.canvas), isLarge ? 14 : 11, '#fff');
    }
    context.shadowBlur = 0;
  }

  #drawGoal(context: CanvasRenderingContext2D, goal: Point): void {
    const { view, enlargement } = this.#settings;
    const at = view.positionOf(goal, context.canvas);
    drawDot(context, at, 11 * enlargement, '#102022');
    drawDot(context, at, 8 * enlargement, '#cafa76');
    drawDot(context, at, 3 * enlargement, '#102022');
  }

  #drawPlayer(context: CanvasRenderingContext2D, player: MapScene['player']): void {
    const { view, enlargement } = this.#settings;
    const { x, y } = view.positionOf(player, context.canvas);
    context.save();
    context.translate(x, y);
    context.rotate(player.angle);
    context.scale(1.4 * enlargement, 1.4 * enlargement);
    context.fillStyle = '#fff';
    context.strokeStyle = '#102022';
    context.lineWidth = 1.5;
    context.beginPath();
    for (const point of ARROW) context.lineTo(...point);
    context.closePath();
    context.stroke();
    context.fill();
    context.restore();
  }

  #drawHelp(context: CanvasRenderingContext2D): void {
    const { help, enlargement } = this.#settings;
    const { width, height } = context.canvas;
    context.textAlign = 'left';
    context.fillStyle = '#0f1c20c0';
    context.fillRect(0, height - 26 * enlargement, width, 26 * enlargement);
    context.fillStyle = '#fff';
    context.font = `bold ${12 * enlargement}px Arial`;
    context.fillText(help, 10, height - 9 * enlargement);
  }
}

function drawDot(
  context: CanvasRenderingContext2D,
  { x, y }: CanvasPoint,
  radius: number,
  color: string,
): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, FULL_CIRCLE);
  context.fill();
}
