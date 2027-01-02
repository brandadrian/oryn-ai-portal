import type { MissionsContent } from '../../content/schemas/missions';
import type { MissionState } from '../../domain/missions/mission-log';
import { asItem, button, element, titleBar } from './elements';

export interface Job {
  id: string;
  title: string;
  from: string;
  task: string;
  state: MissionState;
}

export type Way = 'direct' | 'walk';

/** What the app «Aufträge» needs from the missions. */
export interface JobBook {
  labels: MissionsContent['labels'];
  all: () => readonly Job[];
  start: (id: string, way: Way) => void;
  stop: () => void;
}

export interface JobsViewState {
  title: string;
  empty: string;
  /** The job whose start is being asked about, or null */
  asked: string | null;
  ask: (id: string) => void;
  /** After a start or stop */
  onChange: (isStarted: boolean) => void;
}

const TICK =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';

const SIGN: Record<MissionState, string> = { open: '', running: '', done: TICK };

function actionsOf(job: Job, book: JobBook, { asked, ask, onChange }: JobsViewState): HTMLElement[] {
  const { labels } = book;
  if (job.state === 'running') {
    const stop = () => {
      book.stop();
      onChange(false);
    };
    return [asItem(button(labels.stop, stop))];
  }
  if (asked !== job.id) {
    const start = () => {
      ask(job.id);
    };
    return [asItem(button(job.state === 'done' ? labels.again : labels.start, start))];
  }
  const go = (way: Way) => () => {
    book.start(job.id, way);
    onChange(true);
  };
  return [
    element('p', { className: 'question', textContent: labels.question }),
    asItem(button(labels.direct, go('direct'))),
    asItem(button(labels.walk, go('walk'))),
  ];
}

/** The app «Aufträge»: every mission with its state and what can be done with it. */
export function jobsView(book: JobBook, state: JobsViewState): HTMLElement[] {
  const list = element('div', { className: 'jobs' });
  const jobs = book.all();
  if (jobs.length === 0) list.append(element('p', { className: 'empty', textContent: state.empty }));
  for (const job of jobs) {
    const entry = element('article', {});
    entry.dataset.job = job.id;
    const sign = element('span', { className: `state ${job.state}`, innerHTML: SIGN[job.state] });
    sign.append(book.labels[job.state]);
    const actions = element('div', { className: 'actions' });
    actions.append(...actionsOf(job, book, state));
    entry.append(element('strong', { textContent: job.title }));
    // A phone held sideways has little height, so the question stands alone
    if (state.asked !== job.id) {
      const from = element('small', { textContent: job.from });
      entry.append(from, element('p', { textContent: job.task }), sign);
    }
    entry.append(actions);
    list.append(entry);
  }
  return [titleBar(state.title), list];
}
