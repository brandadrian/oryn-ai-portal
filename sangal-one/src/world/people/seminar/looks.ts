import type { CampusPersonId } from '../../../content/schemas/campus-people';
import type { MoveName } from './moves';

export type HairStyle = 'slick' | 'short' | 'bob' | 'ponytail';

/** How somebody of the seminar looks. Colours are numbers, what is left out is not worn or carried. */
export interface SeminarLook {
  move: MoveName;
  /** Shifts the movements, so that not all students sway together. */
  phase?: number;
  /** Turns only a little to the player. */
  staysPut?: boolean;
  /** The mouth moves with the voice. */
  hasMovingMouth?: boolean;
  isLady?: boolean;
  /** 0 is slim, 1 is a big belly. */
  belly?: number;
  width?: number;
  size: number;
  skin: number;
  iris?: number;
  hair: number;
  hairStyle: HairStyle;
  /** Colour of the strands in slick hair. */
  gel?: number;
  beard?: number;
  top: number;
  hasTurtleneck?: boolean;
  vest?: { color: number; shirt: number };
  suit?: { lapel: number; tie: number };
  legs: number;
  shoe: number;
  sole?: number;
  hasSunglasses?: boolean;
  hasPhone?: boolean;
  hasCup?: boolean;
  hasWatch?: boolean;
  hasBriefcase?: boolean;
  hasLaptop?: boolean;
  backpack?: number;
}

const WHITE = 0xffffff;

/** All invented, except for the lecturer: a friendly parody, source in docs/assets/sources/QUELLEN.md. */
export const SEMINAR_LOOKS: Readonly<Record<CampusPersonId, SeminarLook>> = {
  sales: {
    move: 'sales',
    hasMovingMouth: true,
    size: 1.03,
    skin: 0xdba886,
    hair: 0x3a2618,
    hairStyle: 'slick',
    gel: 0x5b3d28,
    top: 0xbcd3e6,
    vest: { color: 0x1d2b45, shirt: 0xbcd3e6 },
    legs: 0xc9b48c,
    shoe: 0xf1efe9,
    sole: WHITE,
    hasSunglasses: true,
    hasPhone: true,
    hasCup: true,
  },
  lecturer: {
    move: 'lecturer',
    staysPut: true,
    hasMovingMouth: true,
    isLady: true,
    size: 0.97,
    skin: 0xe6b595,
    iris: 0x5b4630,
    hair: 0x5a3a26,
    hairStyle: 'bob',
    top: 0x1f5f68,
    hasTurtleneck: true,
    legs: 0x23262d,
    shoe: 0x1c1b1d,
  },
  jakob: {
    move: 'jakob',
    hasMovingMouth: true,
    belly: 1,
    width: 1.14,
    size: 1.05,
    skin: 0xe0a684,
    hair: 0x6d4327,
    hairStyle: 'short',
    beard: 0x7a4b2c,
    top: 0x5b6f92,
    suit: { lapel: 0x44567a, tie: 0xc9972f },
    legs: 0x566a8c,
    shoe: 0x3a2216,
    hasWatch: true,
    hasBriefcase: true,
  },
  student1: {
    move: 'student',
    phase: 1,
    size: 1,
    skin: 0xc98f6c,
    hair: 0x231a15,
    hairStyle: 'slick',
    gel: 0x3c2c22,
    top: 0xe9eef2,
    vest: { color: 0x2f4a3c, shirt: 0xe9eef2 },
    legs: 0x2c3648,
    shoe: 0xe9e6df,
    sole: WHITE,
    hasLaptop: true,
  },
  student2: {
    move: 'student',
    phase: 3,
    isLady: true,
    size: 0.95,
    skin: 0xe9bb9c,
    hair: 0xa8794a,
    hairStyle: 'ponytail',
    top: 0xf0e9dc,
    vest: { color: 0x6b5a48, shirt: 0xf0e9dc },
    legs: 0x39414f,
    shoe: 0xf1efe9,
    sole: WHITE,
  },
  student3: {
    move: 'student',
    phase: 5,
    size: 1.02,
    skin: 0xe3ae8a,
    hair: 0x8a5a32,
    hairStyle: 'slick',
    gel: 0xa87445,
    top: 0xd6e2ee,
    vest: { color: 0x54242c, shirt: 0xd6e2ee },
    legs: 0xb9a57f,
    shoe: 0x5b3d28,
    hasLaptop: true,
    backpack: 0x2b2f36,
  },
};
