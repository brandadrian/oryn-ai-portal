import type { PhoneContent } from '../../content/schemas/phone';
import type { PhoneCall } from '../../domain/phone/phone-call';
import { button, element } from './elements';
import { jobsView, type JobBook } from './jobs-view';
import { PeekingPhone } from './peeking-phone';
import { callView, contactsView, homeView } from './phone-views';

type View = 'home' | 'contacts' | 'jobs';

export interface PhoneActions {
  call: (index: number) => void;
  choose: (index: number) => void;
  hangUp: () => void;
  /** True while this contact is on the way or already with the player. */
  isVisiting: (index: number) => boolean;
  jobs: JobBook;
}

const STATUS_ICONS =
  '<svg viewBox="0 0 44 12" width="44" height="12" fill="currentColor" aria-hidden="true"><path d="M0 8h3v4H0zM5 5h3v7H5zM10 2h3v10h-3zM22 2h17v8H22zM40 4.5h2v3h-2z"/></svg>';
const CLOCK_INTERVAL_MS = 1000;

/** The phone that slides into the picture from the right. The game goes on while it is open. */
export class PhoneScreen {
  readonly #content: PhoneContent;
  readonly #actions: PhoneActions;
  readonly #root = element('div', { id: 'phone' });
  readonly #clock = element('span', { className: 'clock' });
  readonly #screen = element('div', { className: 'screen' });
  readonly #pocket: PeekingPhone;
  #view: View = 'home';
  #selected = 0;
  #askedJob: string | null = null;
  #shownCall: PhoneCall | null = null;
  #shownState = '';

  constructor(content: PhoneContent, actions: PhoneActions, shortcut: string) {
    this.#content = content;
    this.#actions = actions;
    const { open, close, back } = content.labels;
    this.#pocket = new PeekingPhone(open, shortcut, () => {
      this.toggle(true);
    });
    const statusBar = element('div', { className: 'status' });
    statusBar.append(this.#clock, element('span', { innerHTML: STATUS_ICONS }));
    const navigation = element('div', { className: 'navigation' });
    navigation.append(
      button(back, () => {
        this.back();
      }),
      button(close, () => {
        this.toggle(false);
      }),
    );
    this.#root.append(statusBar, this.#screen, navigation);
    this.#root.setAttribute('role', 'group');
    this.#root.setAttribute('aria-label', open);
    this.#root.inert = true;
    document.body.append(this.#root);
    window.setInterval(() => {
      this.#showTime();
    }, CLOCK_INTERVAL_MS);
    this.#showTime();
    this.#draw();
  }

  get isOpen(): boolean {
    return !this.#root.inert;
  }

  toggle(isOpen = !this.isOpen): void {
    if (isOpen === this.isOpen) return;
    this.#root.inert = !isOpen;
    this.#root.classList.toggle('open', isOpen);
    this.#pocket.setTakenOut(isOpen);
    this.#showTime();
    if (isOpen && !this.#shownCall) this.#show('home');
  }

  /** One step back: from a call to the list, from a list to the apps, from there away. */
  back(): void {
    if (this.#shownCall) this.#actions.hangUp();
    else if (this.#view === 'home') this.toggle(false);
    else this.#show('home');
  }

  select(step: 1 | -1): void {
    const count = this.#items().length;
    if (count === 0) return;
    this.#selected = (this.#selected + step + count) % count;
    this.#markSelected();
  }

  confirm(): void {
    this.#items()[this.#selected]?.click();
  }

  /** Shows the call, or the contacts again once it is over. Redraws only after a change. */
  showCall(call: PhoneCall | null): void {
    const state = call ? `${call.step} ${String(call.spoken.length)}` : '';
    if (call === this.#shownCall && state === this.#shownState) return;
    this.#shownCall = call;
    this.#shownState = state;
    this.#show('contacts');
  }

  /** Brings the list up to date, for example after somebody has left. */
  refresh(): void {
    if (this.isOpen && this.#view !== 'home' && !this.#shownCall) this.#draw();
  }

  #show(view: View): void {
    this.#view = view;
    this.#selected = 0;
    this.#askedJob = null;
    this.#draw();
  }

  #draw(): void {
    this.#root.classList.toggle('in-call', this.#shownCall !== null);
    this.#screen.replaceChildren(...this.#createView());
    this.#markSelected();
  }

  #createView(): HTMLElement[] {
    const { call, choose, hangUp, isVisiting } = this.#actions;
    if (this.#shownCall) return callView(this.#content, this.#shownCall, choose, hangUp);
    if (this.#view === 'contacts') return contactsView(this.#content, isVisiting, call);
    if (this.#view === 'jobs') return this.#createJobs();
    const openJobs = this.#actions.jobs.all().filter(({ state }) => state === 'open').length;
    return homeView(this.#content, openJobs, (view) => {
      this.#show(view);
    });
  }

  #createJobs(): HTMLElement[] {
    const { jobs: title, noJobs: empty } = this.#content.labels;
    return jobsView(this.#actions.jobs, {
      title,
      empty,
      asked: this.#askedJob,
      ask: (id) => {
        this.#askedJob = id;
        this.#draw();
      },
      onChange: (isStarted) => {
        this.#show('jobs');
        if (isStarted) this.toggle(false);
      },
    });
  }

  #items(): HTMLButtonElement[] {
    return [...this.#screen.querySelectorAll<HTMLButtonElement>('button[data-item]')];
  }

  #markSelected(): void {
    for (const [index, item] of this.#items().entries()) {
      item.classList.toggle('selected', index === this.#selected);
      if (index === this.#selected) item.scrollIntoView({ block: 'nearest' });
    }
  }

  #showTime(): void {
    const now = new Date();
    const time = now.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    this.#clock.textContent = time;
    this.#pocket.showTime(time);
  }
}
