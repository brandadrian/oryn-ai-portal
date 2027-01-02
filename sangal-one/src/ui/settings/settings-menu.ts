import type { MenusContent, VolumeName } from '../../content/schemas/menus';
import { MenuWindow, type MenuHost } from '../menu/menu-window';
import { element } from '../phone/elements';

const SHORTCUT = { code: 'KeyO', label: 'O' } as const;
const VOLUMES: readonly VolumeName[] = ['all', 'sfx', 'radio'];
const GEAR =
  '<svg viewBox="0 0 24 24" width=20 height=20 fill=none stroke=currentColor stroke-width=1.8 aria-hidden=true><circle cx=12 cy=12 r=3.2 /><path d="M10.3 2.8h3.4l.5 2.7 1.9.8 2.3-1.6 2.4 2.4-1.6 2.3.8 1.9 2.7.5v3.4l-2.7.5-.8 1.9 1.6 2.3-2.4 2.4-2.3-1.6-1.9.8-.5 2.7h-3.4l-.5-2.7-1.9-.8-2.3 1.6-2.4-2.4 1.6-2.3-.8-1.9-2.7-.5v-3.4l2.7-.5.8-1.9-1.6-2.3 2.4-2.4 2.3 1.6 1.9-.8z" transform="translate(0 -1) scale(1 1.0)"/></svg>';

export interface SettingsHost extends MenuHost {
  levels: readonly { id: string; name: string }[];
  currentLevel: string;
  chooseLevel: (id: string) => void;
  /** Pictures per second to choose from, 0 is no limit */
  frameLimits: readonly number[];
  frameLimit: () => number;
  setFrameLimit: (limit: number) => void;
  isRateShown: () => boolean;
  setRateShown: (isShown: boolean) => void;
  volumes: Readonly<Record<VolumeName, number>>;
  setVolume: (name: VolumeName, percent: number) => void;
  isSoundOn: () => boolean;
  setSound: (isOn: boolean) => void;
  showStart: () => void;
}

function article(title: string, ...content: HTMLElement[]): HTMLElement {
  const result = element('article', {});
  result.append(element('h3', { textContent: title }), ...content);
  return result;
}

function choiceRow(...buttons: HTMLButtonElement[]): HTMLParagraphElement {
  const result = element('p', { className: 'choice' });
  result.append(...buttons);
  return result;
}

/** Window with the quality and rate of the pictures, the volume and the way back to the start screen. */
export class SettingsMenu {
  readonly window: MenuWindow;
  readonly #labels: MenusContent;
  readonly #host: SettingsHost;
  readonly #muteButton = element('button', { id: 'muteButton' });

  constructor(labels: MenusContent, host: SettingsHost, hasKeyboard: boolean) {
    this.#labels = labels;
    this.#host = host;
    this.window = new MenuWindow('settings', host);
    this.window.releasesFocus = true;
    this.window.onOpen = () => {
      this.#labelMuteButton();
    };
    const { dialog, trigger } = this.window;
    const { title, description } = labels.settings;
    const close = this.window.closeButton(labels.close, hasKeyboard ? SHORTCUT.label : '');
    close.className = 'close';
    dialog.append(
      close,
      element('h2', { textContent: title }),
      this.#qualityArticle(),
      this.#frameRateArticle(),
      this.#volumeArticle(),
      this.#gameArticle(),
    );
    this.window.closeOnBackdrop();
    trigger.title = title;
    trigger.setAttribute('aria-label', description);
    trigger.innerHTML = GEAR;
    document.body.append(dialog, trigger);
    window.addEventListener('keydown', (event) => {
      if (event.code === SHORTCUT.code && !event.repeat) this.window.toggle();
    });
  }

  #qualityArticle(): HTMLElement {
    const { levels, currentLevel, chooseLevel } = this.#host;
    const buttons = levels.map(({ id, name }) => {
      const button = element('button', { textContent: name });
      button.dataset.level = id;
      button.setAttribute('aria-pressed', String(id === currentLevel));
      button.addEventListener('click', () => {
        chooseLevel(id);
      });
      return button;
    });
    const { qualityTitle, qualityNote } = this.#labels.settings;
    return article(qualityTitle, choiceRow(...buttons), element('p', { textContent: qualityNote }));
  }

  #frameRateArticle(): HTMLElement {
    const { frameRateTitle, frameRateNote, frameRateUnlimited, frameRateShow } = this.#labels.settings;
    const host = this.#host;
    const buttons = host.frameLimits.map((limit) => {
      const button = element('button', { textContent: limit ? String(limit) : frameRateUnlimited });
      button.dataset.frames = String(limit);
      return button;
    });
    const show = element('button', { id: 'rateButton', textContent: frameRateShow });
    const mark = () => {
      for (const button of buttons)
        button.setAttribute('aria-pressed', String(Number(button.dataset.frames) === host.frameLimit()));
      show.setAttribute('aria-pressed', String(host.isRateShown()));
    };
    for (const button of buttons)
      button.addEventListener('click', () => {
        host.setFrameLimit(Number(button.dataset.frames));
        mark();
      });
    show.addEventListener('click', () => {
      host.setRateShown(!host.isRateShown());
      mark();
    });
    mark();
    const note = element('p', { textContent: frameRateNote });
    return article(frameRateTitle, choiceRow(...buttons), choiceRow(show), note);
  }

  #volumeArticle(): HTMLElement {
    this.#muteButton.addEventListener('click', () => {
      this.#host.setSound(!this.#host.isSoundOn());
      this.#labelMuteButton();
    });
    return article(
      this.#labels.settings.volumeTitle,
      ...VOLUMES.map((name) => this.#volumeSlider(name)),
      choiceRow(this.#muteButton),
    );
  }

  #volumeSlider(name: VolumeName): HTMLLabelElement {
    const percent = String(this.#host.volumes[name]);
    const slider = element('input', { type: 'range', min: '0', max: '100' });
    slider.dataset.volume = name;
    slider.setAttribute('value', percent);
    const output = element('output', { textContent: percent });
    slider.addEventListener('input', () => {
      output.value = slider.value;
      this.#host.setVolume(name, Number(slider.value));
    });
    const label = element('label', {});
    label.append(this.#labels.settings.volumes[name], slider, output);
    return label;
  }

  #gameArticle(): HTMLElement {
    const { gameTitle, newStart } = this.#labels.settings;
    const button = element('button', { id: 'newStart', textContent: newStart });
    button.addEventListener('click', () => {
      this.window.dialog.close();
      this.#host.showStart();
    });
    return article(gameTitle, choiceRow(button));
  }

  #labelMuteButton(): void {
    const { mute, unmute } = this.#labels.settings;
    this.#muteButton.textContent = this.#host.isSoundOn() ? mute : unmute;
  }
}
