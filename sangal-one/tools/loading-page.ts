import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/** The loading screen shows before anything else is loaded, so the sayings of the start year and the logo are written into the page. */
const CONTENT = 'src/content/2027/loading.json';
const LOGO = 'public/assets/logo/logo.svg';

export function loadingPage(): Plugin {
  return {
    name: 'loading-page',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const { sayings } = JSON.parse(readFileSync(CONTENT, 'utf8')) as { sayings: string[] };
        return html
          .replace('__SAYINGS__', () => JSON.stringify(sayings).replaceAll('<', '\\u003c'))
          .replace('__LOGO__', () => readFileSync(LOGO, 'utf8'));
      },
    },
  };
}
