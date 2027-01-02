import type { Paragraph } from '../../content/schemas/credits';
import { element } from '../phone/elements';

/** Text with links to other websites, ready to be put into an element. */
export function paragraphNodes(parts: Paragraph): (string | HTMLAnchorElement)[] {
  return parts.map((part) =>
    typeof part === 'string'
      ? part
      : element('a', { href: part.url, target: '_blank', rel: 'noopener', textContent: part.text }),
  );
}
