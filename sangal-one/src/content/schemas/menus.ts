import { z } from 'zod';
import { text } from './basics';

const settings = z.strictObject({
  title: text,
  description: text,
  qualityTitle: text,
  qualityNote: text,
  frameRateTitle: text,
  frameRateNote: text,
  frameRateShow: text,
  volumeTitle: text,
  volumes: z.strictObject({ all: text, sfx: text, radio: text }),
  mute: text,
  unmute: text,
  gameTitle: text,
  newStart: text,
});

/** Labels of the menus and of the map. They are the same in every year. */
export const menus = z.strictObject({
  close: text,
  start: z.strictObject({ whoTitle: text, whereTitle: text, begin: text }),
  settings,
  loading: z.strictObject({ failed: text, retry: text, back: text, anyway: text }),
  info: z.strictObject({ title: text, creditsTitle: text, trigger: text, description: text }),
  guide: z.strictObject({ title: text, note: text, search: text, nothingFound: text }),
  map: z.strictObject({ touchHelp: text, mouseHelp: text, loading: text, failed: text }),
  touch: z.strictObject({ enter: text, leave: text, enterKey: text, brake: text, hop: text }),
});

export type MenusContent = z.infer<typeof menus>;
export type VolumeName = keyof MenusContent['settings']['volumes'];
