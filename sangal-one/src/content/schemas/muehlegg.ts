import { z } from 'zod';
import { color, keyLetter, pair, text, triple } from './basics';
import { houseLook } from './place-basics';

const times = z.strictObject({
  /** From closing the doors until they are open again */
  seconds: z.number().positive(),
  doorSeconds: z.number().positive(),
  rampSeconds: z.number().positive(),
});

const station = z.strictObject({
  name: text,
  /** Where the player gets in or calls the car: x, z, and how near one has to be */
  board: pair,
  reach: z.number().positive(),
  /** Where the player gets out: x, z, direction */
  exit: triple,
  /** Middle of the display: x, height, z and the direction it faces */
  display: z.tuple([z.number(), z.number(), z.number(), z.number()]),
});

const good = z.strictObject({
  key: keyLetter,
  text,
  kind: z.enum(['coffee', 'glace', 'croissant']),
  color,
});

export const muehlegg = z.strictObject({
  source: text,
  houseLooks: z.array(houseLook),
  /** Measured house behind the hall, drawn by hand */
  machineHouse: text,
  /** Course of the Steinach: x, z */
  stream: z.array(pair).min(2),
  /** Words on the signs and on the car of the funicular */
  ride: z.strictObject({
    /** With the player, and empty after somebody has called the car */
    times: z.strictObject({ ride: times, call: times }),
    stations: z.strictObject({ valley: station, top: station }),
    /** Floor of the car in the valley, at the mouth of the tunnel and at the top: x, height, z */
    way: z.tuple([triple, triple, triple]),
    /** Direction in which the car arrives at the top: x, z */
    arrival: pair,
    /** {to} is a station, {seconds} the time until the car is there, {view} the other view */
    texts: z.strictObject({
      board: text,
      offer: text,
      call: text,
      called: text,
      coming: text,
      riding: text,
      wait: text,
      viewInside: text,
      viewOutside: text,
      displayReady: text,
      displayAway: text,
      displayComing: text,
      displayLeaving: text,
    }),
  }),
  /** What can be walked on inside the two stations */
  walkways: z.strictObject({
    name: text,
    /** From and to are x, height, z */
    floors: z.array(z.strictObject({ from: triple, to: triple, halfWidth: z.number().positive() })).min(1),
    /** Where the ground is cut open: x, z */
    openings: z.array(z.strictObject({ from: pair, to: pair, halfWidth: z.number().positive() })),
  }),
  /** Kiosk Georg at the upper station */
  kiosk: z.strictObject({
    question: text,
    goods: z.array(good).min(1),
    sellerLine: text,
    /** Where the guest and the seller stand: x, z */
    guest: pair,
    seller: pair,
    /** Direction of the front in radians */
    turn: z.number(),
  }),
  labels: z.strictObject({ hall: text, gable: text, carSide: text, carRoof: text }),
});
export type MuehleggContent = z.infer<typeof muehlegg>;
