import { PICTURE_SIZE } from './picture-cards';

/** What is written on a bus */
export interface BusLettering {
  kind: string;
  /** Number and goal of the line, or null for a service trip */
  line: { ref: string; destination: string } | null;
  /** Fleet number */
  number: string;
  /** Number of the number plate in the strip of plates */
  plate: number;
  plateCount: number;
  /** The strip with all number plates, two columns of rows that are 64 pixels high */
  plates: CanvasImageSource;
  /** Real width of that strip, if it is not painted in full size */
  platesWidth?: number;
}

type Context = CanvasRenderingContext2D;

const DARK = '#0b0e10';
const LIGHT = '#f4f4f1';
const AMBER = '#ffab3d';

function fillRect(pen: Context, box: readonly [number, number, number, number], color: string): void {
  pen.fillStyle = color;
  pen.fillRect(...box);
}

/** Line number and goal in the display at the top, and the number again on the right. */
function paintDisplay(pen: Context, lettering: BusLettering): void {
  const post = lettering.kind === 'post';
  const led = post || lettering.kind === 'bus' ? AMBER : '#f2f7ee';
  const { line } = lettering;
  fillRect(pen, [0, 0, PICTURE_SIZE.width, 126], DARK);
  pen.font = 'bold 92px Arial Narrow,Arial';
  pen.fillStyle = led;
  const number = line ? line.ref : '';
  const text = line ? line.destination : post ? 'PostAuto' : 'Dienstfahrt';
  const left = number ? 40 + pen.measureText(number).width + 34 : 24;
  pen.fillText(number, 26, 68);
  pen.font = 'bold 78px Arial Narrow,Arial';
  pen.fillText(text, left, 68, 752 - left);
  pen.textAlign = 'center';
  pen.font = 'bold 108px Arial Narrow,Arial';
  pen.fillText(number, 896, 68, 230);
  pen.textAlign = 'left';
}

/** The name of the company, once for the dark and once for the pale side. */
function paintBrand(pen: Context, left: number, colors: readonly [string, string], post: boolean): void {
  pen.font = '600 76px Arial Narrow,Arial';
  pen.fillStyle = colors[0];
  if (post) {
    pen.fillText('PostAuto', left + 8, 192, 480);
    return;
  }
  pen.fillText('st.galler', left + 8, 192);
  pen.fillStyle = colors[1];
  pen.fillText('bus', left + 8 + pen.measureText('st.galler').width, 192);
}

/** Paints everything a bus carries: display, company name, fleet number and number plates. */
export function paintBusSigns(pen: Context, lettering: BusLettering): void {
  const post = lettering.kind === 'post';
  pen.clearRect(0, 0, PICTURE_SIZE.width, PICTURE_SIZE.height);
  pen.textBaseline = 'middle';
  pen.textAlign = 'left';
  paintDisplay(pen, lettering);
  paintBrand(pen, 0, [post ? '#fcc200' : '#26292b', '#dc232b'], post);
  paintBrand(pen, 512, [post ? '#1b2024' : LIGHT, LIGHT], post);
  pen.fillStyle = LIGHT;
  pen.font = 'bold 92px Arial';
  if (!post) pen.fillText('VBSG', 8, 322);
  pen.fillStyle = '#3a3d40';
  pen.font = 'bold 60px Arial';
  pen.fillText(lettering.number, 300, 322);
  const index = lettering.plate % lettering.plateCount;
  const share = (lettering.platesWidth ?? PICTURE_SIZE.width) / PICTURE_SIZE.width;
  const [x, y, width, height] = [(index % 2) * 512, (index >> 1) * 64, 512, 64].map((one) => one * share);
  pen.drawImage(lettering.plates, x ?? 0, y ?? 0, width ?? 0, height ?? 0, 0, 448, 512, 64);
}
