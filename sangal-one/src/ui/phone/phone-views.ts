import type { PhoneContent } from '../../content/schemas/phone';
import type { PhoneCall } from '../../domain/phone/phone-call';
import { button, element } from './elements';
import { createPortrait } from './portrait';

const CONTACTS_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.5"/><path d="M3 21c0-5 4-7.5 9-7.5s9 2.5 9 7.5z"/></svg>';
const JOBS_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14v17H5zM9 2.5h6v3H9zM9 11h6M9 15h6"/></svg>';

/** Marks an element that the arrow keys can reach. */
const asItem = (entry: HTMLButtonElement): HTMLButtonElement => {
  entry.dataset.item = '';
  return entry;
};

function appTile(label: string, icon: string, name: string, onOpen: () => void): HTMLElement {
  const tile = asItem(button('', onOpen));
  tile.className = `app ${name}`;
  const picture = element('span', { className: 'icon', innerHTML: icon });
  tile.append(picture, label);
  return tile;
}

export function homeView(
  { labels, jobs }: PhoneContent,
  open: (view: 'contacts' | 'jobs') => void,
): HTMLElement[] {
  const apps = element('div', { className: 'apps' });
  const jobTile = appTile(labels.jobs, JOBS_ICON, 'jobs-app', () => {
    open('jobs');
  });
  if (jobs.length > 0)
    jobTile.append(element('span', { className: 'badge', textContent: String(jobs.length) }));
  apps.append(
    appTile(labels.contacts, CONTACTS_ICON, 'contacts-app', () => {
      open('contacts');
    }),
    jobTile,
  );
  return [apps];
}

const titleBar = (title: string) => element('div', { className: 'title', textContent: title });

export function contactsView(
  { contacts, labels }: PhoneContent,
  isVisiting: (index: number) => boolean,
  call: (index: number) => void,
): HTMLElement[] {
  const list = element('div', { className: 'contacts' });
  for (const [index, contact] of contacts.entries()) {
    const row = asItem(
      button('', () => {
        call(index);
      }),
    );
    row.dataset.contact = contact.id;
    row.append(
      createPortrait(contact.portrait),
      element('strong', { textContent: contact.name }),
      element('small', { textContent: isVisiting(index) ? labels.onTheWay : contact.role }),
    );
    list.append(row);
  }
  return [titleBar(labels.contacts), list];
}

export function jobsView({ jobs, labels }: PhoneContent): HTMLElement[] {
  const list = element('div', { className: 'jobs' });
  if (jobs.length === 0) list.append(element('p', { textContent: labels.noJobs }));
  for (const job of jobs) {
    const entry = element('article', {});
    entry.append(
      element('strong', { textContent: job.title }),
      element('small', { textContent: job.from }),
      element('p', { textContent: job.description }),
    );
    list.append(entry);
  }
  return [titleBar(labels.jobs), list];
}

export function callView(
  { labels }: PhoneContent,
  call: PhoneCall,
  choose: (index: number) => void,
  hangUp: () => void,
): HTMLElement[] {
  const isRinging = call.step === 'ringing';
  const caller = element('div', { className: isRinging ? 'caller ringing' : 'caller' });
  caller.append(
    createPortrait(call.contact.portrait),
    element('strong', { textContent: call.contact.name }),
    element('small', { textContent: isRinging ? labels.ringing : labels.talking }),
  );
  const talk = element('div', { className: 'talk' });
  for (const { speaker, text } of call.spoken.slice(-2)) {
    talk.append(element('p', { className: speaker, textContent: text }));
  }
  const replies = element('div', { className: 'replies' });
  for (const [index, reply] of call.replies.entries()) {
    const option = button(reply.say, () => {
      choose(index);
    });
    replies.append(asItem(option));
  }
  const end = asItem(button(labels.hangUp, hangUp));
  end.className = 'hang-up';
  return [caller, talk, replies, end];
}
