import type { Point } from '../../shared/geometry';

const SCALE = 1.1;
/** The player stands in the middle of the canvas. */
const MIDDLE = 79;
/** A goal further away than this stays at the edge. */
const GOAL_REACH_M = 62;
const COLORS = { ground: '#293940', goal: '#cafa76', car: '#6bd8ff', player: 'white' };
const PLAYER_ARROW = [
  [7, 8],
  [0, 5],
  [-7, 8],
] as const;

export interface SmallMapScene {
  player: Point & { angle: number };
  /** Aim of the running mission, or next stop of the tour */
  goal: Point | null;
  /** The player's own car while nobody drives it */
  car: Point | null;
  drawStreets: (context: CanvasRenderingContext2D) => void;
  drawScooters: (context: CanvasRenderingContext2D) => void;
}

function drawDot(context: CanvasRenderingContext2D, { x, z }: Point, color: string): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, z, 6, 0, 7);
  context.fill();
}

function goalOnMap(player: Point, goal: Point): Point {
  const share = Math.min(1, GOAL_REACH_M / Math.hypot(goal.x - player.x, goal.z - player.z));
  return { x: player.x + (goal.x - player.x) * share, z: player.z + (goal.z - player.z) * share };
}

/** The round map in the corner. The player is always in the middle, north is up. */
export function drawSmallMap(canvas: HTMLCanvasElement, scene: SmallMapScene): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { player, goal, car } = scene;
  context.fillStyle = COLORS.ground;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.translate(MIDDLE - player.x * SCALE, MIDDLE - player.z * SCALE);
  context.scale(SCALE, SCALE);
  scene.drawStreets(context);
  if (goal) drawDot(context, goalOnMap(player, goal), COLORS.goal);
  scene.drawScooters(context);
  if (car) drawDot(context, car, COLORS.car);
  context.translate(player.x, player.z);
  context.rotate(player.angle);
  context.fillStyle = COLORS.player;
  context.beginPath();
  context.moveTo(0, -10);
  for (const [x, y] of PLAYER_ARROW) context.lineTo(x, y);
  context.fill();
  context.restore();
}
