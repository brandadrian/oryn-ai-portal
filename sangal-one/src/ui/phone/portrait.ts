import type { PortraitLook } from '../../content/schemas/phone';

const HATS: Record<PortraitLook['hat'], (color: string) => string> = {
  none: () => '',
  cap: (color) =>
    `<path d="M12 17a12 11 0 0 1 24 0z" fill="${color}"/><path d="M11 16.5h28a3 2 0 0 1 0 3H11z" fill="${color}"/><path d="M12 15.5h24v1.8H12z" fill="#c8202b"/>`,
  butcher: (color) => `<path d="M13 9h22v8H13z" fill="${color}"/>`,
  bun: (color) => `<circle cx="24" cy="6" r="5" fill="${color}"/>`,
};

const GLASSES =
  '<g fill="#14181c"><rect x="14.5" y="20" width="8.5" height="6" rx="2.5"/><rect x="25" y="20" width="8.5" height="6" rx="2.5"/><path d="M22 21.5h4v1.5h-4z"/></g>';
const EYES = '<g fill="#1b1d20"><circle cx="19.5" cy="23" r="1.5"/><circle cx="28.5" cy="23" r="1.5"/></g>';

/** A small drawn picture of a contact. */
export function createPortrait(look: PortraitLook): HTMLElement {
  const picture = document.createElement('span');
  picture.className = 'portrait';
  picture.setAttribute('aria-hidden', 'true');
  picture.innerHTML = `<svg viewBox="0 0 48 48"><path d="M0 0h48v48H0z" fill="${look.background}"/>
<path d="M6 48c0-9 7-13 18-13s18 4 18 13z" fill="${look.top}"/><path d="M20 30h8v8a4 3 0 0 1-8 0z" fill="${look.skin}"/>
<ellipse cx="24" cy="18" rx="12" ry="11" fill="${look.hair}"/><ellipse cx="24" cy="23.5" rx="10" ry="11" fill="${look.skin}"/>
<path d="M13.5 18a10.5 9 0 0 1 21 0c-6-3-15-3-21 0z" fill="${look.hair}"/>${HATS[look.hat](look.hatColor)}
${look.glasses ? GLASSES : EYES}<path d="M19 29c3 3 7 3 10 0" fill="none" stroke="#8a3b32" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  return picture;
}
