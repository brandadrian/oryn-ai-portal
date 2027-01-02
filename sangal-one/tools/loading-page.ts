import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/** The loading screen shows before anything else is loaded, so the sayings of the start year and the logo are written into the page. */
const CONTENT = 'src/content/2027/loading.json';
const LOGO = 'public/assets/logo/logo.svg';

export function loadingPage(): Plugin[] {
  return [fillLoadingScreen(), paintBeforeStylesheet()];
}

/**
 * A stylesheet in the head holds back the first picture until it has arrived. The build puts it behind the loading
 * screen, which has its own style: the screen is painted at once, everything after the link waits for the styles.
 */
function paintBeforeStylesheet(): Plugin {
  const link = /[ \t]*<link rel="stylesheet"[^>]*>\n?/g;
  return {
    name: 'paint-before-stylesheet',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const styles = html.match(link) ?? [];
        return html.replace(link, '').replace(/[ \t]*<header>/, (header) => styles.join('') + header);
      },
    },
  };
}

function fillLoadingScreen(): Plugin {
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
