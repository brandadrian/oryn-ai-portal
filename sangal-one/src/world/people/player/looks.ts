import type { CharacterId } from '../../../domain/people/player-character';
import type { FigureMaterials } from './materials';

export interface SkinLook {
  skin: number;
  flush: number;
  beard: number;
  /** How dark the shadow of the beard is, 0 to 1. */
  shade: number;
  cheek: number;
  jaw: number;
  iris: number;
  lid: number;
  brow: number;
}

/** Everything that differs between the bodies of the player's figures. */
export interface PlayerLook {
  face: SkinLook;
  chinWidth: number;
  pants: number;
  shoe: number;
  sole: number;
  shoeStripe?: number;
  top: number;
  shirt: keyof FigureMaterials;
  hasChestPocket: boolean;
  /** Size of the belly, 0 to 1. */
  belly: number;
  belt: number;
  collar: number;
  placket: { color: number; z: number };
  shoulderWidth: number;
  /** Factors for width, front and back; missing for the slim figure. */
  stout?: { thigh: Girth; shin: Girth; sleeve: Girth };
  sleeveEnd: number;
  cuff: { color: number; below: number; above: number; girth: Girth };
  watch: { strap: number; face: number; material: keyof FigureMaterials };
}

type Girth = readonly [width: number, front: number, back: number];

const saba: PlayerLook = {
  face: {
    skin: 0xd29a78,
    flush: 0xc26e55,
    beard: 0x80746c,
    shade: 0.5,
    cheek: 0.1,
    jaw: 0.08,
    iris: 0x4a3321,
    lid: 0xc68c6b,
    brow: 0x332e2c,
  },
  chinWidth: 0.135,
  pants: 0x2f3b52,
  shoe: 0xe9e6df,
  sole: 0xffffff,
  shoeStripe: 0x7d2430,
  top: 0x7d2430,
  shirt: 'plain',
  hasChestPocket: false,
  belly: 1,
  belt: 0x1c1a19,
  collar: 0xe9dfd2,
  placket: { color: 0x6c1c27, z: 0.145 },
  shoulderWidth: 0.232,
  stout: { thigh: [1.1, 1.08, 1.06], shin: [1.1, 1.1, 1.08], sleeve: [1.12, 1.1, 1.1] },
  sleeveEnd: -0.27,
  cuff: { color: 0xe9dfd2, below: 0.006, above: 0.012, girth: [0.0705, 0.072, 0.074] },
  watch: { strap: 0xc9ced2, face: 0x1f2a33, material: 'shiny' },
};

const ueli: PlayerLook = {
  face: {
    skin: 0xe2aa86,
    flush: 0xd37b62,
    beard: 0x9c8377,
    shade: 0.28,
    cheek: 0.15,
    jaw: 0.13,
    iris: 0x3d5a63,
    lid: 0xd59b78,
    brow: 0x2a211d,
  },
  chinWidth: 0.15,
  pants: 0x6a5a44,
  shoe: 0x5b3d28,
  sole: 0x2b211b,
  top: 0x3f6fa8,
  shirt: 'edelweiss',
  hasChestPocket: true,
  belly: 0.52,
  belt: 0x4b2f1d,
  collar: 0x7ba3d0,
  placket: { color: 0x35609a, z: 0.142 },
  shoulderWidth: 0.216,
  sleeveEnd: -0.36,
  cuff: { color: 0x7ba3d0, below: 0.012, above: 0.022, girth: [0.066, 0.068, 0.07] },
  watch: { strap: 0x3a2a1e, face: 0xf1ead8, material: 'plain' },
};

export const PLAYER_LOOKS: Record<CharacterId, PlayerLook> = { saba, ueli };
