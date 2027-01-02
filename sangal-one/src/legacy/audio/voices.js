// SANGAL ONE · Sprechstimmen: kleine Tondateien, erst beim ersten Gebrauch geladen (erzeugt mit tools/build_voices.py)
// Ordner der Dateien
import { game } from '../core/state.js';
import { starting } from '../ui/start.js';
import { archive } from '../ui/guide.js';
import { settings } from '../ui/settings.js';
import { info } from '../ui/info.js';
import { audio, gainNode, nearness, playing, sfxBus, soundOn } from './sound.js';
import { content } from '../core/loaded-data.js';
import { cos, hypot, sin } from '../core/renderer.js';

export let sayVoice, loadVoice, sayLine;
export const VOICE_BASE = 'assets/voices/';
export function setup() {
  {
    const store = new Map(),
      active = new Set();
    const still = () =>
      starting ||
      archive.open ||
      settings.open ||
      info.open ||
      !document.getElementById('big').hidden ||
      document.hidden;
    // Ältere Safari kennen decodeAudioData nur mit Rückruf
    const decode = (b) =>
      new Promise((ok, no) => {
        let p = audio.decodeAudioData(b, ok, no);
        p?.catch?.(no);
      });
    // Ergibt den Ton oder null, wenn die Datei fehlt
    loadVoice = (id) => {
      if (!audio) return Promise.resolve(null);
      if (!store.has(id))
        store.set(
          id,
          fetch(VOICE_BASE + id + '.mp3')
            .then((r) => {
              if (!r.ok) throw new Error(r.status);
              return r.arrayBuffer();
            })
            .then(decode)
            .catch(() => null),
        );
      return store.get(id);
    };
    // Spricht an der Stelle X,Z, hörbar bis range Meter; at(): laufende Stelle für bewegte Figuren.
    // Ergibt die Dauer in Sekunden, sobald der Ton beginnt, 0 wenn nichts zu hören ist
    sayVoice = async (id, X, Z, range = 30, to, at) => {
      if (!playing() || still()) return 0;
      let b = await loadVoice(id);
      if (!b || !playing() || still()) return 0;
      let s = audio.createBufferSource(),
        g = gainNode(0),
        p = audio.createStereoPanner?.(),
        o = { s, g, p, X, Z, range, at };
      s.buffer = b;
      s.connect(g);
      if (p) {
        g.connect(p);
        p.connect(to || sfxBus);
      } else g.connect(to || sfxBus);
      place(o, true);
      active.add(o);
      s.onended = () => {
        active.delete(o);
        g.disconnect();
        p?.disconnect();
      };
      s.start();
      return b.duration;
    };
    // Speaks a displayed line if there is a file for it. Returns false otherwise
    sayLine = (text, X, Z, range, at) => {
      const id = content.voices[text];
      if (!id) return false;
      sayVoice(id, X, Z, range, undefined, at);
      return true;
    };
    // Lautstärke nach Abstand, leicht nach links oder rechts gerückt
    function place(o, now) {
      if (o.at) [o.X, o.Z] = o.at();
      let t = audio.currentTime,
        dx = o.X - game.x,
        dz = o.Z - game.z,
        l = hypot(dx, dz),
        vol = 1.15 * nearness(o.X, o.Z, o.range),
        pan = l > 0.5 ? ((0.6 * (dx * cos(game.a) + dz * sin(game.a))) / l) * Math.min(1, l / 4) : 0;
      if (now) {
        o.g.gain.value = vol;
        if (o.p) o.p.pan.value = pan;
      } else {
        o.g.gain.setTargetAtTime(vol, t, 0.06);
        o.p?.pan.setTargetAtTime(pan, t, 0.06);
      }
    }
    setInterval(() => {
      for (let o of active)
        if (!soundOn || still()) {
          active.delete(o);
          try {
            o.s.stop();
          } catch {}
        } else place(o);
    }, 90);
  }
}
