import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/** The year the game starts in. Its sayings are written into the page, which shows them before any code is loaded. */
const CONTENT = 'src/content/2027/loading.json';

export function loadingSayings(): Plugin {
  return {
    name: 'loading-sayings',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const { sayings } = JSON.parse(readFileSync(CONTENT, 'utf8')) as { sayings: string[] };
        return html.replace('__SAYINGS__', () => JSON.stringify(sayings).replaceAll('<', '\\u003c'));
      },
    },
  };
}
