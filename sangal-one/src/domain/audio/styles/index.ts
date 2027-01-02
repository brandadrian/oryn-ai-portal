import type { ImprovisedStation, SongStation, Station } from '../../../content/schemas/radio';
import { Song } from '../song';
import type { Instrument, Random } from '../sound';
import { playBrassBand } from './brass';
import { playHouse } from './house';
import { playLaendler } from './laendler';
import { playLofi } from './lofi';
import { playPolka } from './polka';
import { playRock } from './rock';
import { improvise, type Band, type ImprovisedStyle, type Step, type StylePlayer } from './style';
import { playSynthwave } from './synthwave';

const IMPROVISED: Record<ImprovisedStation['style'], ImprovisedStyle> = {
  house: playHouse,
  lofi: playLofi,
  laendler: playLaendler,
  synthwave: playSynthwave,
  rock: playRock,
};

const COMPOSED: Record<SongStation['style'], (song: Song, to: Instrument, step: Step) => void> = {
  brass: playBrassBand,
  polka: playPolka,
};

export function createStyle(station: Station, band: Band, random: Random): StylePlayer {
  if (!('song' in station)) return improvise(station, IMPROVISED[station.style], band, random);
  const song = new Song(station.song);
  const play = COMPOSED[station.style];
  return {
    step(step) {
      play(song, band.dry, step);
    },
    renew() {
      // A composed song stays the same
    },
  };
}
