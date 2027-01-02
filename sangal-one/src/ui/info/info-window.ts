import type { ControlSection } from '../../content/schemas/controls';
import type { CreditsContent } from '../../content/schemas/credits';
import type { MenusContent } from '../../content/schemas/menus';
import { MenuWindow, type MenuHost } from '../menu/menu-window';
import { paragraphNodes } from '../menu/paragraph';
import { element } from '../phone/elements';

export interface InfoContent {
  labels: MenusContent;
  sections: readonly ControlSection[];
  credits: CreditsContent['full'];
}

function sectionArticle({ title, entries }: ControlSection): HTMLElement {
  const list = element('dl', {});
  for (const { key, effect } of entries) {
    list.append(element('dt', { textContent: key }), element('dd', { textContent: effect }));
  }
  const article = element('article', {});
  article.append(element('h3', { textContent: title }), list);
  return article;
}

function creditsArticle(title: string, paragraphs: CreditsContent['full']): HTMLElement {
  const article = element('article', { id: 'credits' });
  article.append(element('h3', { textContent: title }));
  for (const parts of paragraphs) {
    const paragraph = element('p', {});
    paragraph.append(...paragraphNodes(parts));
    article.append(paragraph);
  }
  return article;
}

/** Creates the window with all controls and with the sources of data, pictures and sounds. */
export function createInfoWindow(
  { labels, sections, credits }: InfoContent,
  host: MenuHost,
  shortcut: string,
): MenuWindow {
  const menu = new MenuWindow('info', host);
  menu.releasesFocus = true;
  const { title, creditsTitle, trigger, description } = labels.info;
  const close = menu.closeButton(labels.close, shortcut);
  close.id = 'closeInfo';
  const controls = element('div', {});
  controls.append(...sections.map(sectionArticle));
  menu.dialog.append(
    close,
    element('h2', { textContent: title }),
    controls,
    creditsArticle(creditsTitle, credits),
  );
  menu.closeOnBackdrop();
  menu.trigger.textContent = 'i';
  menu.trigger.title = trigger;
  menu.trigger.setAttribute('aria-label', description);
  document.body.append(menu.dialog, menu.trigger);
  return menu;
}
