// Entry point: loads the city data, then starts the parts of the game in a fixed order
import './ui/styles/index.css';
import { loadCity } from './legacy/core/loaded-data.js';
import { setupAll } from './legacy/setup-all.js';

async function start() {
  await loadCity();
  if (import.meta.env.MODE === 'test') (await import('./expose-for-tests.js')).exposeForTests();
  setupAll();
}

start().catch((error) => {
  console.error(error);
  const note = document.createElement('p');
  note.style.cssText = 'position:fixed;inset:40% 0 auto;text-align:center';
  note.textContent = `Stadtdaten konnten nicht geladen werden (${error.message}).`;
  document.body.append(note);
});
