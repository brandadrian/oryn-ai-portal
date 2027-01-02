import { Color, Group, type BufferGeometry, type Material } from 'three';
import type { MusicianContent } from '../../content/schemas/street-musicians';
import type { PosedFigure } from './figure-builder';
import type { UpperBodyPose } from './figure-kit';
import type { StreetKit } from './pipo';

type Face = [BufferGeometry, Material];
type Bend = (figure: PosedFigure, goal: UpperBodyPose, seconds: number, rate?: number) => void;

const SKIN = 0xe0a985;
const BLACK = 0x1b1d20;
const WOOD = 0x8a6a4a;
const SEAT_HEIGHT = 0.43;
/** A hip of a standing figure is 0.9 m high, on the stool 0.5 m. */
const SITTING_DROP = 0.4;
const HAT_HEIGHT = 0.235;

const colorOf = (hex: string): number => new Color(hex).getHex();

/** How the arms hold each instrument, while playing and in a pause. `swing` moves with the beat. */
const HOLDS = {
  oergeli: {
    drop: SITTING_DROP,
    playing: (swing: number, tap: number) =>
      [-0.35, 0.12 + swing * 0.09, -1.15 + tap, -0.2 + swing * 0.1] as const,
    resting: [-0.35, 0.12, -1.1, -0.1] as const,
  },
  clarinet: {
    drop: 0,
    playing: (swing: number, tap: number) => [-0.55 + swing * 0.05, 0.02, -1.35 + tap * 2, -0.5] as const,
    resting: [-0.15, 0.08, -0.75, -0.35] as const,
  },
};

function createInstrument({ parts, shapes: { cube, round } }: StreetKit, color: number) {
  const group = new Group();
  const half = (side: number): Group => {
    const end = new Group();
    const list = parts()
      .add(cube, color, 0, 0, 0, 0.09, 0.26, 0.17)
      .add(cube, 0xd8c89a, side * 0.048, 0, 0, 0.008, 0.22, 0.13);
    for (let row = 0; row < 5; row++)
      for (const column of [-1, 1])
        list.add(round, 0xf6f4ee, column * 0.022, 0.085 - row * 0.042, 0.088, 0.024, 0.024, 0.012);
    list.mesh(end);
    group.add(end);
    return end;
  };
  const ends = [half(-1), half(1)] as const;
  const bellows = new Group();
  const folds = parts();
  for (let i = -3; i <= 3; i++) folds.add(cube, i % 2 ? 0x24262a : 0x3a3d42, i / 7, 0, 0, 0.11, 0.24, 0.15);
  folds.mesh(bellows);
  group.add(bellows);
  /** `open`: width of the bellows in metres. */
  const stretch = (open: number) => {
    bellows.scale.x = open;
    ends[0].position.x = -open / 2 - 0.04;
    ends[1].position.x = open / 2 + 0.04;
  };
  stretch(0.16);
  return { group, stretch };
}

/** From the mouth down to in front of the chest. */
function createClarinet({ parts, shapes: { rod } }: StreetKit, color: number): Group {
  const group = new Group();
  const list = parts()
    .bar(color, [0, 0, 0], [0, -0.44, 0.26], 0.036)
    .bar(color, [0, -0.44, 0.26], [0, -0.5, 0.295], 0.062);
  for (let key = 1; key <= 6; key++)
    list.add(rod, 0xd8dcdc, 0, -key * 0.055 + 0.012, key * 0.033 + 0.012, 0.014, 0.012, 0.014);
  list.mesh(group);
  group.position.set(0, 1.51, 0.13);
  return group;
}

function createCap({ parts, shapes: { round, cube } }: StreetKit, color: number): Group {
  const cap = new Group();
  parts()
    .add(round, color, 0, 0, -0.005, 0.25, 0.1, 0.27)
    .add(cube, color, 0, -0.01, 0.135, 0.15, 0.018, 0.08)
    .mesh(cap);
  return cap;
}

function createHat({ parts, shapes: { rod } }: StreetKit, color: number): Group {
  const hat = new Group();
  parts()
    .add(rod, color, 0, 0, 0, 0.31, 0.014, 0.31)
    .add(rod, color, 0, 0.055, 0, 0.21, 0.11, 0.22)
    .add(rod, BLACK, 0, 0.02, 0, 0.214, 0.022, 0.224)
    .mesh(hat);
  return hat;
}

/** The open instrument case with two coins in front of him, and a stool if he sits. */
function createThings({ parts, shapes: { rod, cube } }: StreetKit, hasStool: boolean): Group {
  const things = new Group();
  const list = parts();
  if (hasStool) {
    list.add(cube, WOOD, 0, SEAT_HEIGHT, -0.02, 0.36, 0.04, 0.3);
    for (const x of [-0.14, 0.14])
      for (const z of [-0.12, 0.08]) list.add(cube, WOOD, x, SEAT_HEIGHT / 2, z, 0.035, SEAT_HEIGHT, 0.035);
  }
  list
    .add(cube, BLACK, 0, 0.03, 0.95, 0.56, 0.05, 0.3)
    .add(cube, 0x7a2a35, 0, 0.057, 0.95, 0.52, 0.006, 0.26)
    .add(cube, BLACK, 0, 0.16, 1.13, 0.56, 0.27, 0.03, -0.35)
    .add(rod, 0xd9c36a, -0.08, 0.064, 0.93, 0.035, 0.006, 0.035)
    .add(rod, 0xbfc2c6, 0.06, 0.064, 0.98, 0.03, 0.006, 0.03);
  list.mesh(things);
  return things;
}

function createBody(kit: StreetKit, face: Face, { look, instrument }: MusicianContent) {
  const { shapes } = kit;
  const beard = colorOf(look.beard);
  const figure = kit.body({
    coat: colorOf(look.shirt),
    pants: colorOf(look.trousers),
    skin: SKIN,
    shoe: BLACK,
    face,
    torso(torso) {
      if (!look.waistcoat) return;
      const waistcoat = colorOf(look.waistcoat);
      for (const side of [-1, 1])
        torso.add(shapes.cube, waistcoat, side * 0.105, 1.16, 0.135, 0.14, 0.46, 0.05);
      torso.add(shapes.cube, waistcoat, 0, 1.16, -0.13, 0.36, 0.46, 0.05);
    },
    head(head) {
      if (look.hair) head.add(shapes.round, colorOf(look.hair), 0, 0.17, -0.025, 0.222, 0.18, 0.22);
      head
        .add(shapes.round, beard, 0, 0.13, -0.03, 0.225, instrument === 'oergeli' ? 0.2 : 0.1, 0.2)
        .add(shapes.round, beard, 0, 0.035, 0.085, 0.15, instrument === 'oergeli' ? 0.11 : 0.07, 0.09);
    },
  });
  if (instrument === 'oergeli')
    for (const { hip, knee } of figure.legs) {
      hip.rotation.x = -1.45;
      knee.rotation.x = 1.45;
    }
  return figure;
}

/** The instrument in his hands; `move` follows the beat. */
function createPlayed(kit: StreetKit, { look, instrument }: MusicianContent) {
  const color = colorOf(look.instrument);
  if (instrument === 'clarinet') {
    const group = createClarinet(kit, color);
    return {
      group,
      move: (swing: number, isPlaying: boolean) => {
        group.rotation.x = isPlaying ? -swing * 0.08 : 0.25;
      },
    };
  }
  const { group, stretch } = createInstrument(kit, color);
  group.position.set(0, 1.03, 0.33);
  return {
    group,
    move: (swing: number) => {
      stretch(0.17 + swing * 0.07);
    },
  };
}

/** A street musician with instrument, hat, case and, if he sits, a stool. */
export function createMusician(kit: StreetKit, face: Face, bend: Bend, data: MusicianContent) {
  const isSitting = data.instrument === 'oergeli';
  const hold = HOLDS[data.instrument];
  const figure = createBody(kit, face, data);
  const played = createPlayed(kit, data);
  figure.group.add(played.group);
  const hat = (isSitting ? createHat : createCap)(kit, colorOf(data.look.hat));
  figure.head.add(hat);
  const things = createThings(kit, isSitting);
  let time = 0;
  return {
    figure,
    things,
    place(x: number, ground: number, z: number, facing: number) {
      figure.group.position.set(x, ground - hold.drop, z);
      things.position.set(x, ground, z);
      figure.group.rotation.y = things.rotation.y = facing;
    },
    /** `isGreeting`: he lifts his hat with his right hand. */
    animate(seconds: number, isPlaying: boolean, isGreeting: boolean) {
      time += seconds;
      const swing = isPlaying ? Math.sin(time * 2.6) : 0;
      const tap = isPlaying ? Math.sin(time * 11) * 0.06 : 0;
      const raised = [-1.9, 0.35, -1.7, -0.2] as const;
      const goal: UpperBodyPose = isPlaying
        ? [hold.playing(swing, tap), hold.playing(swing, -tap), [0.12, swing * 0.08]]
        : [hold.resting, hold.resting, [0, 0]];
      bend(figure, isGreeting ? [raised, goal[1], [-0.1, 0]] : goal, seconds);
      played.move(swing, isPlaying);
      // Standing, his upper body sways with the music
      figure.group.rotation.z = isSitting ? 0 : swing * 0.035;
      hat.position.set(0, HAT_HEIGHT + (isGreeting ? 0.14 : 0), 0.005);
    },
  };
}

/** A passer-by who stops to listen. */
export function createListener(
  kit: StreetKit,
  face: Face,
  bend: Bend,
  { shirt, trousers, hair }: MusicianContent['listeners'][number],
) {
  const figure = kit.body({
    coat: colorOf(shirt),
    pants: colorOf(trousers),
    skin: SKIN,
    shoe: BLACK,
    face,
    head(head) {
      head.add(kit.shapes.round, colorOf(hair), 0, 0.17, -0.02, 0.225, 0.19, 0.23);
    },
  });
  let time = 0;
  return {
    figure,
    animate(seconds: number, isClapping: boolean) {
      time += seconds;
      const apart = Math.sin(time * 22) * 0.18;
      const clap = [-0.6, 0.1, -1.4, -0.45 + apart] as const;
      const hanging = [0, 0.1, -0.2, 0] as const;
      bend(figure, isClapping ? [clap, clap, [0, 0]] : [hanging, hanging, [0.05, 0]], seconds, 16);
    },
  };
}
