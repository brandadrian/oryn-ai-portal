import type { MeshStandardMaterial, Texture } from 'three';
import type { StationContent } from '../../../content/schemas/station';
import type { Random } from '../../../shared/random';
import type { Lettering } from '../lettering';
import { paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

type Labels = StationContent['labels'];

const DIAL_PX = 256;
const HALF_PX = DIAL_PX / 2;

function paintHands(context: Context, ink: string): void {
  const now = new Date();
  const hours = (now.getHours() % 12) + now.getMinutes() / 60;
  const minutes = now.getMinutes();
  for (const [angle, length, width] of [
    [(hours * Math.PI) / 6, 64, 13],
    [(minutes * Math.PI) / 30, 96, 9],
  ] as const) {
    context.save();
    context.rotate(angle);
    context.fillStyle = ink;
    context.fillRect(-width / 2, -length, width, length + 18);
    context.restore();
  }
}

/** Round clock of the station: face, marks and hands at the time of painting */
function createDial([face, ink, rim]: [string, string, string]): MeshStandardMaterial {
  const material = createSurface(
    paintTexture(DIAL_PX, DIAL_PX, (context, fill) => {
      context.clearRect(0, 0, DIAL_PX, DIAL_PX);
      context.translate(HALF_PX, HALF_PX);
      for (const [radius, color] of [
        [126, rim],
        [114, face],
      ] as const) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(0, 0, radius, 0, 7);
        context.fill();
      }
      for (let hour = 0; hour < 12; hour++) {
        fill(-5, -106, hour % 3 ? 6 : 10, hour % 3 ? 18 : 28, ink);
        context.rotate(Math.PI / 6);
      }
      paintHands(context, ink);
    }),
  );
  material.alphaTest = 0.5;
  return material;
}

/** Sign with a ground and letters in the middle */
export const createBoard = (
  { text, color, textColor }: { text: string; color: string; textColor: string },
  font = 'bold 64px Arial',
  width = 512,
): MeshStandardMaterial =>
  createSurface(
    paintTexture(width, 96, (context, fill) => {
      fill(0, 0, width, 96, color);
      context.fillStyle = textColor;
      context.font = font;
      context.textAlign = 'center';
      context.fillText(text, width / 2, 71, width - 24);
    }),
  );

/** Letters without a ground, for fronts and gables */
export function createLetters({ text, color, font }: Lettering): MeshStandardMaterial {
  const material = createSurface(
    paintTexture(1024, 96, (context) => {
      context.clearRect(0, 0, 1024, 96);
      context.fillStyle = color;
      context.font = font;
      context.textAlign = 'center';
      context.fillText(text, 512, 72, 1010);
    }),
  );
  material.alphaTest = 0.4;
  return material;
}

const TRACKS = 8;
const TRACK_PX = 128;

/** Blue signs with the number of the track, eight in a row */
const paintTrackNumbers = (word: string): Texture =>
  paintTexture(TRACKS * TRACK_PX, TRACK_PX, (context, fill) => {
    fill(0, 0, TRACKS * TRACK_PX, TRACK_PX, '#1b4fa0');
    context.fillStyle = '#fff';
    context.textAlign = 'center';
    for (let i = 0; i < TRACKS; i++) {
      context.font = 'bold 22px Arial';
      context.fillText(word, i * TRACK_PX + 64, 30);
      context.font = 'bold 84px Arial';
      context.fillText(String(i + 1), i * TRACK_PX + 64, 106);
    }
  });

/** Board of the next trains */
const paintDepartures = (departures: Labels['departures']): Texture =>
  paintTexture(512, 128, (context, fill) => {
    fill(0, 0, 512, 128, '#10151a');
    context.font = 'bold 27px Arial';
    departures.forEach(({ line, time, to }, i) => {
      fill(8, 10 + i * 39, 48, 30, i % 2 ? '#2c62b8' : '#c3202a');
      context.fillStyle = '#fff';
      context.fillText(line, i ? 14 : 18, 35 + i * 39);
      context.fillText(time, 70, 35 + i * 39);
      context.fillText(to, 160, 35 + i * 39, 340);
    });
  });

function paintLandscape(context: Context): void {
  context.fillStyle = '#e8b64c';
  context.beginPath();
  context.arc(190, 110, 46, 0, 7);
  context.fill();
  context.fillStyle = '#4f7f58';
  context.beginPath();
  context.moveTo(0, 190);
  context.quadraticCurveTo(80, 90, 150, 170);
  context.quadraticCurveTo(200, 120, 256, 180);
  context.lineTo(256, 256);
  context.lineTo(0, 256);
  context.fill();
}

/** Poster of the lake on the left half, timetable on the right half, 512 pixels wide and 256 high */
export function paintPosterInto(context: Context, fill: Fill, random: Random, labels: Labels): void {
  fill(0, 0, 512, 256, '#f4f1e8');
  fill(0, 0, 256, 70, '#2f6f8f');
  paintLandscape(context);
  context.fillStyle = '#fff';
  context.font = 'bold 34px Georgia';
  context.fillText(labels.posterTitle, 40, 48);
  fill(256, 0, 256, 40, '#c3202a');
  context.font = 'bold 24px Arial';
  context.fillText(labels.timetable, 270, 29);
  for (let row = 0; row < 17; row++) {
    fill(268, 52 + row * 11.5, 20, 6, '#33383b');
    for (let column = 0; column < 9; column++)
      if (random() < 0.8) fill(296 + column * 23, 52 + row * 11.5, 16, 5, '#70767a');
  }
}

const paintPoster = (random: Random, labels: Labels): Texture =>
  paintTexture(512, 256, (context, fill) => {
    paintPosterInto(context, fill, random, labels);
  });

export interface SignMaterials {
  clockWhite: MeshStandardMaterial;
  clockGable: MeshStandardMaterial;
  clockStone: MeshStandardMaterial;
  hallLetters: MeshStandardMaterial;
  departures: MeshStandardMaterial;
  trackNumbers: MeshStandardMaterial;
  stationName: MeshStandardMaterial;
  annexLetters: MeshStandardMaterial;
  postLetters: MeshStandardMaterial;
  roundhouseLetters: MeshStandardMaterial;
  poster: MeshStandardMaterial;
}

/** Clocks, signs and letters of the station */
export function createSignMaterials(random: Random, labels: Labels): SignMaterials {
  return {
    clockWhite: createDial(['#f6f5f0', '#17191b', '#2b2e31']),
    clockGable: createDial(['#a7adb0', '#1f2a3a', '#47505c']),
    clockStone: createDial(['#87847b', '#22211f', '#d3c9b4']),
    hallLetters: createLetters(labels.hall),
    departures: createSurface(paintDepartures(labels.departures)),
    trackNumbers: createSurface(paintTrackNumbers(labels.track)),
    stationName: createBoard(labels.stationName),
    annexLetters: createLetters(labels.annex),
    postLetters: createLetters(labels.postOffice),
    roundhouseLetters: createLetters(labels.roundhouse),
    poster: createSurface(paintPoster(random, labels)),
  };
}
