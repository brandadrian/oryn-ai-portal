// Entry point: loads the city data, then starts the parts of the game in a fixed order
import './ui/styles/index.css';
import { loadYear } from './app/choose-year';
import { loadCity } from './app/parts/core/loaded-data';

async function start(): Promise<void> {
  const year = await loadYear();
  await loadCity(year);
  if (import.meta.env.MODE === 'test') (await import('./expose-for-tests')).exposeForTests();
  year.setUp();
}

start().catch((error: unknown) => {
  console.error(error);
  const note = document.createElement('p');
  note.style.cssText = 'position:fixed;inset:40% 0 auto;text-align:center';
  const reason = error instanceof Error ? error.message : String(error);
  note.textContent = `Stadtdaten konnten nicht geladen werden (${reason}).`;
  document.body.append(note);
});
