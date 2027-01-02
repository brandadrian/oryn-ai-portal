// SANGAL ONE · Former names for world/building-kit/body-collector.ts and wall-frame.ts
import { game } from '../../core/state.js';
import { S } from '../../core/renderer.js';
import { painted } from '../facades.js';
import { BodyCollector, createBodyShapes } from '../../../world/building-kit/body-collector';
import { addStoneFigure } from '../../../world/building-kit/stone-figure';
import { WallFrame } from '../../../world/building-kit/wall-frame';

const shapes = createBodyShapes();
export const WERKFORM = {
  kugel: shapes.ball,
  stab: shapes.post,
  rund: shapes.column,
  acht: shapes.octagon,
  kegel: shapes.cone,
  wuerfel: shapes.cube,
};

export class Werk extends BodyCollector {
  constructor(x = 0, y = 0, z = 0, turn = 0) {
    super(shapes, [x, y, z], turn);
  }
  get M() {
    return this.origin;
  }
  at(x, y, z, turn = 0, scale = 1) {
    return this.moveTo([x, y, z], turn, scale);
  }
  form(shape, color, matrix) {
    this.addWith(shape, color, matrix);
  }
  put(shape, color, x, y, z, w = 1, h = w, d = w, turn = 0, pitch = 0, roll = 0) {
    return this.add(WERKFORM[shape] ?? shape, color, [x, y, z], { size: [w, h, d], turn, pitch, roll });
  }
  glied(from, to, radius, color, endRadius) {
    return this.limb(from, to, radius, color, endRadius);
  }
  dreh(profile, sides, color, x = 0, y = 0, z = 0, turn = 0, w = 1, d = 1) {
    return this.lathe(profile, sides, color, [x, y, z], { size: [w, 1, d], turn });
  }
  ring(outer, hole, bottom, height, color, steps) {
    return super.ring(outer, hole ?? null, [bottom, height], color, steps);
  }
  figur(x, y, z, height, color, { kleid, arme, dreh } = {}) {
    addStoneFigure(this, [x, y, z], { height, color, hasRobe: kleid, hands: arme, turn: dreh });
    return this;
  }
  fertig(parent = S, material = painted) {
    return this.addTo(parent, material);
  }
}

/** The batch is looked up at every call, because some places keep a frame and draw with it later. */
export function wandRahmen(x, z, u, v, base, eave) {
  const line = { from: { x, z }, to: { x: u, z: v }, base, eave };
  const frame = new WallFrame(game.batch, line);
  const current = () => new WallFrame(game.batch, line);
  return {
    l: frame.length,
    rot: frame.turn,
    b: base,
    H: frame.height,
    pt: (m, y, d) => frame.at(m, y, d),
    add: (kind, m, y, d, w, h, t, color, tilt) => current().part(kind, [m, y, d], [w, h, t], color, tilt),
    flaeche: (material, left, right, bottom, top, d, w = 1, h = 1) =>
      current().face(material, [left, right], [bottom, top], d, [w, h]),
    wallFrame: current,
  };
}
