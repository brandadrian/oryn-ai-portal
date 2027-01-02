// Entry point: loads the city data, then starts the parts of the game in a fixed order
import './ui/styles/index.css';
import { loadYear } from './app/choose-year';
import { loadCity } from './app/parts/core/loaded-data';
import { Progress } from './domain/loading/progress';
import { LoadingScreen } from './ui/loading/loading-screen';

/** Steps of the start besides the files of the city: the code of the year, building the city and its first picture */
const OTHER_STEPS = 3;

/** The loading screen stands in index.html and is already visible */
const screen = new LoadingScreen();
const progress = new Progress();

/** Lets the browser paint the bar before it is busy for a while */
const nextPicture = (): Promise<unknown> =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function start(): Promise<void> {
  const year = await loadYear();
  let total = OTHER_STEPS;
  screen.progress(progress.update(1, total + 1));
  await loadCity(year, (loaded, files) => {
    total = files + OTHER_STEPS;
    screen.progress(progress.update(loaded + 1, total));
  });
  if (import.meta.env.MODE === 'test') (await import('./expose-for-tests')).exposeForTests();
  await nextPicture();
  year.setUp();
}

start().catch((error: unknown) => {
  console.error(error);
  const reason = error instanceof Error ? error.message : String(error);
  screen.offer(
    [
      {
        label: 'Nomol probiere',
        press: () => {
          location.reload();
        },
      },
    ],
    `Stadtdaten konnten nicht geladen werden (${reason}).`,
  );
});
