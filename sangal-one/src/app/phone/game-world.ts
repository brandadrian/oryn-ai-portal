import type { ContactId } from '../../content/schemas/phone';
import type { Obstacle } from '../../domain/phone/phone-call';
import type { Point } from '../../shared/geometry';
import type { Figure, FigureKit, VisitorFigure } from '../../world/people/figure-kit';
import type { AudioOutput } from '../../audio/phone-sounds';

/** Stands for a visitor in the list of passers-by, so that vehicles brake for them. */
export interface StandIn {
  /** Tells the traffic where the visitor is and returns how far vehicles pushed them aside. */
  follow: (place: Point, y: number, ahead: Point) => Point;
  remove: () => void;
}

/** Somebody who usually stands at a fixed place in the city. */
export interface HomeFigure {
  /** Places where the figure stands. */
  places: () => readonly Point[];
  setAway: (isAway: boolean) => void;
}

/** What the phone needs from the rest of the game. The former scripts hand it in. */
export interface GameWorld {
  kit: FigureKit;
  player: () => Point & { isDriving: boolean; isUnderground: boolean };
  /** True while a menu covers the game. */
  isPaused: () => boolean;
  groundAt: (x: number, z: number) => number;
  /** Distance to the next wall, tree or other obstacle in metres. */
  clearanceAt: (x: number, z: number) => number;
  /** Where cars, buses or trains drive */
  isStreet: (x: number, z: number) => boolean;
  /** Distance to the next vehicle in metres. */
  vehicleDistance: (x: number, z: number) => number;
  isSeen: (x: number, z: number) => boolean;
  say: (figure: Figure, text: string, seconds: number, at: () => readonly [number, number]) => void;
  /** Speaks a line into the player's ear. */
  sayOnPhone: (text: string, earpiece: AudioNode) => void;
  audioOutput: () => AudioOutput | null;
  createPipo: () => Figure;
  createTrudi: () => VisitorFigure;
  createStandIn: (place: Point) => StandIn;
  homes: Partial<Record<ContactId, HomeFigure>>;
  obstacleFor: (id: ContactId) => Obstacle;
  giveBratwurst: () => void;
  cameraDistance: (x: number, z: number) => number;
}
