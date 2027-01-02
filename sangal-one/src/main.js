// Entry point: loads the city data, then starts the parts of the game in a fixed order
import './ui/styles/index.css';
import { loadYear } from './app/choose-year';
import { loadCity } from './legacy/core/loaded-data.js';

async function start() {
  const year = await loadYear();
  await loadCity(year);
  if (import.meta.env.MODE === 'test') (await import('./expose-for-tests.js')).exposeForTests();
  year.setUp();
}

start().catch((error) => {
  console.error(error);
  const note = document.createElement('p');
  note.style.cssText = 'position:fixed;inset:40% 0 auto;text-align:center';
  note.textContent = `Stadtdaten konnten nicht geladen werden (${error.message}).`;
  document.body.append(note);
});
