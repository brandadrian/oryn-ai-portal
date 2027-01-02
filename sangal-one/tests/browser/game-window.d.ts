import type { Mixer } from '../../src/audio/mixer';
import type { Radio } from '../../src/audio/radio';
import type { BufferGeometry, Object3D, PerspectiveCamera, WebGLRenderer } from 'three';

/** Names that the test build puts on window, see src/expose-for-tests.ts. Only what the tests use. */
declare global {
  interface Window {
    x: number;
    z: number;
    a: number;
    v: number;
    pitch: number;
    drive: boolean;
    keys: Record<string, number>;
    camDistance: number;
    cx: number;
    cz: number;
    ownCar: { x: number; z: number };
    S: Object3D;
    readonly shirtGeo: BufferGeometry;
    C: PerspectiveCamera;
    R: WebGLRenderer;
    hero: { group: Object3D };
    people: { group?: Object3D; out?: { t: number } | null }[];
    chooseCharacter: (name: string) => void;
    fleet: { group?: Object3D }[];
    /** Material of the soft shadows */
    blob: unknown;
    readonly playerPhone: {
      readonly screen: { toggle: (isOpen?: boolean) => void; readonly isOpen: boolean };
      readonly callStep: string | null;
      readonly visitors: readonly {
        contact: { id: string };
        state: string;
        place: { x: number; z: number };
        sendAway: () => void;
        update: (seconds: number, mayTalk: boolean) => void;
      }[];
    };
    readonly mustard: {
      readonly chaser: { x: number; z: number; state: string } | null;
      readonly stands: readonly { name: string; butcher: string; counter: { x: number; z: number } }[];
    };
    readonly footballTraining: {
      readonly isActive: boolean;
      readonly invitation: { readonly state: string };
      readonly round: { readonly target: { x: number; y: number } | null };
      readonly training: {
        readonly canShoot: boolean;
        readonly step: string;
        readonly tally: Record<'shot' | 'goal' | 'save' | 'miss' | 'passToPlayer', number>;
        readonly keeper: { place: { x: number; z: number }; dive: object | null; stretch: number };
        readonly passer: { place: { x: number; z: number } };
      };
      readonly frame: {
        readonly origin: { x: number; z: number };
        toWorld: (place: { x: number; z: number }) => { x: number; z: number };
      };
    };
    readonly missions: {
      readonly target: { x: number; z: number } | null;
      readonly log: { countHit: (game: string) => object | null };
    };
    readonly mixer: Mixer;
    readonly radio: Radio;
    sayVoice: (id: string, x: number, z: number, range: number) => Promise<number>;
    readonly lastUI: number;
    readonly starting: boolean;
    readonly archive: HTMLDialogElement;
    beginGame: () => void;
    jumpTo: (x: number, z: number, then?: () => void) => void;
    toggleRide: () => void;
    levelStep: () => void;
    heroStep: (seconds: number) => void;
    placeCamera: (dt: number, hold: boolean) => void;
    hit: (x: number, z: number) => boolean;
    blocked: (x: number, z: number) => boolean;
    solid: (x: number, z: number) => boolean;
    ground: (x: number, z: number) => number;
    gc: () => void;
  }
}
