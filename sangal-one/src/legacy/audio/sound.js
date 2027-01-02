// SANGAL ONE · Klang: Motor, Hupe, Stadt, Schritte und Glocken, alles mit WebAudio erzeugt (keine Tondateien)
// Lautstärke 0 bis 100, 70 ist normal laut
import { game } from '../core/state.js';
import { PI, hypot } from '../core/renderer.js';
import { rentalScooters } from '../traffic/scooters.js';
import { archive } from '../ui/guide.js';
import { starting } from '../ui/start.js';
import { settings } from '../ui/settings.js';
import { key } from '../ui/input.js';
import { fleet, say } from '../traffic/vehicles.js';
import { hop, stride, swingLeg } from '../ui/camera.js';
import { radioTick } from './radio.js';

export let phone,
  masterBase,
  audio,
  soundOn,
  master,
  sfxBus,
  radioBus,
  echo,
  hiss,
  engine,
  others,
  bellNext,
  birdNext,
  stepMark,
  soundButton,
  tyreHum,
  roadHum,
  bumpLast;
export const volume = { all: 70, sfx: 70, radio: 70 };
export const loudness = (k) => (volume[k] / 70) ** 1.6;
export function setVolume(k, n) {
  volume[k] = n;
  localStorage.setItem('sangal.laut', JSON.stringify(volume));
  if (audio) {
    let t = audio.currentTime;
    master.gain.setTargetAtTime(masterBase * loudness('all'), t, 0.05);
    sfxBus.gain.setTargetAtTime(loudness('sfx'), t, 0.05);
  }
}
export function soundLabel() {
  soundButton.textContent =
    (soundOn ? 'Ton an' : 'Ton aus') + (document.documentElement.classList.contains('touch') ? '' : '　N');
}
// Erst nach einer Eingabe starten, wie es die Browser verlangen
export function startAudio() {
  if (!soundOn) return;
  if (audio) {
    if (audio.state != 'running' && !document.hidden) audio.resume();
    return;
  }
  let A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  // iPhone: als Medienton abspielen, sonst bleibt das Spiel bei umgelegtem Stummschalter still
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  audio = new A();
  audio.resume();
  master = audio.createGain();
  let limit = audio.createDynamicsCompressor();
  limit.threshold.value = -12;
  limit.ratio.value = 6;
  master.gain.value = masterBase * loudness('all');
  master.connect(limit);
  limit.connect(audio.destination);
  sfxBus = gainNode(loudness('sfx'), master);
  radioBus = gainNode(0, master);
  // Zwei Sekunden Rauschen und ein Hall aus abklingendem Rauschen
  let n = audio.sampleRate * 2,
    soft = 0;
  hiss = audio.createBuffer(1, n, audio.sampleRate);
  let h = hiss.getChannelData(0);
  for (let i = 0; i < n; i++) h[i] = Math.random() * 2 - 1;
  let tail = audio.createBuffer(2, (audio.sampleRate * 1.8) | 0, audio.sampleRate);
  for (let c = 0; c < 2; c++) {
    let d = tail.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      soft += (Math.random() * 2 - 1 - soft) * 0.35;
      d[i] = soft * (1 - i / d.length) ** 2.6;
    }
  }
  echo = audio.createConvolver();
  echo.buffer = tail;
  echo.connect(master);
  engine = engineVoice();
  others = engineVoice();
  // Stadtrauschen: tief gefiltertes Rauschen, langsam auf- und abschwellend. Bewusst kaum hörbar, lautes Rauschen stört
  let city = noiseLoop('lowpass', phone ? 480 : 300, 0.5),
    air = noiseLoop('bandpass', 900, 0.4),
    lfo = audio.createOscillator(),
    depth = gainNode(0.005);
  city.g.gain.value = 0.02;
  air.g.gain.value = 0.002;
  lfo.frequency.value = 0.07;
  lfo.connect(depth);
  depth.connect(city.g.gain);
  lfo.start();
  tyreHum = noiseLoop('bandpass', 1150, 5);
  tyreHum.g.gain.value = 0;
  roadHum = noiseLoop('lowpass', 500, 0.3);
  roadHum.g.gain.value = 0;
}
export function gainNode(v, to) {
  let g = audio.createGain();
  g.gain.value = v;
  if (to) g.connect(to);
  return g;
}
export function noiseLoop(type, f, q, to = sfxBus) {
  let s = audio.createBufferSource(),
    b = audio.createBiquadFilter(),
    g = gainNode(0, to);
  s.buffer = hiss;
  s.loop = true;
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  s.connect(b);
  b.connect(g);
  s.start(0, Math.random() * 2);
  return { s, b, g };
}
// Motor: Sägezahn und Rechteck eine Oktave tiefer durch einen Tiefpass, dazu Rütteln im Leerlauf
export function engineVoice() {
  let g = gainNode(0, sfxBus),
    b = audio.createBiquadFilter(),
    o = audio.createOscillator(),
    u = audio.createOscillator(),
    k = gainNode(0.5, b),
    w = gainNode(0.42, b),
    trem = audio.createOscillator(),
    td = gainNode(0.0, g.gain);
  b.type = 'lowpass';
  b.Q.value = 1.2;
  b.connect(g);
  o.type = 'sawtooth';
  u.type = 'square';
  o.connect(k);
  u.connect(w);
  trem.connect(td);
  for (let q of [o, u, trem]) q.start();
  return { g, b, o, u, trem, td };
}
export function setEngine(e, t, speed, push, vol) {
  let at = audio.currentTime,
    s = Math.abs(speed),
    gears = t.key == 'bus' ? 4 : 5,
    r = (s / t.top) * gears,
    gear = Math.min(gears - 1, Math.floor(r)),
    f = Math.min(1.1, r - gear),
    rev = s < 0.3 ? 0 : 0.25 + f * 0.55 + gear * 0.05;
  let hz = (38 + rev * 78) * (0.55 + t.tone * 0.5);
  e.o.frequency.setTargetAtTime(hz * 2, at, 0.06);
  e.u.frequency.setTargetAtTime(hz, at, 0.06);
  e.b.frequency.setTargetAtTime((190 + rev * 620 + push * 260) * (phone ? 2.2 : 1), at, 0.08);
  e.g.gain.setTargetAtTime(vol * (0.045 + rev * 0.05 + push * 0.03), at, 0.08);
  e.trem.frequency.setTargetAtTime(hz / 3, at, 0.1);
  e.td.gain.setTargetAtTime(vol * 0.014, at, 0.1);
}
export function hush(e) {
  if (e) {
    e.g.gain.setTargetAtTime(0, audio.currentTime, 0.08);
    e.td.gain.setTargetAtTime(0, audio.currentTime, 0.05);
  }
}
// Einzelner Ton mit Hüllkurve, auch für die Musik
export function tone(to, type, f, at, dur, vol, o = {}) {
  let s = audio.createOscillator(),
    g = audio.createGain(),
    end = at + dur + (o.r || 0.06);
  s.type = type;
  s.frequency.setValueAtTime(f, at);
  if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, at + (o.slide || dur));
  if (o.det) s.detune.value = o.det;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + (o.a || 0.006));
  if (o.hold) g.gain.setValueAtTime(vol, at + Math.max(o.a || 0.006, dur));
  g.gain.exponentialRampToValueAtTime(0.0004, end);
  g.gain.linearRampToValueAtTime(0, end + 0.01);
  if (o.lp) {
    let b = audio.createBiquadFilter();
    b.type = 'lowpass';
    b.Q.value = o.q || 0.8;
    b.frequency.setValueAtTime(o.lp, at);
    if (o.lpTo) b.frequency.exponentialRampToValueAtTime(o.lpTo, at + dur);
    s.connect(b);
    b.connect(g);
  } else s.connect(g);
  g.connect(to);
  s.start(at);
  s.stop(end + 0.02);
}
export function burst(to, at, dur, vol, type, f, q = 0.8) {
  let s = audio.createBufferSource(),
    b = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = hiss;
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0004, at + dur);
  s.connect(b);
  b.connect(g);
  g.connect(to);
  s.start(at, Math.random() * 1.8, dur + 0.02);
}
export const playing = () => audio && soundOn && audio.state == 'running';
export function nearness(X, Z, range) {
  return Math.max(0, 1 - hypot(X - game.x, Z - game.z) / range) ** 2;
}
export function sfxHorn(ve) {
  if (!playing()) return;
  if (ve.type.standing) return rentalScooters.ring();
  let own = ve === game.ride,
    vol = own ? 0.16 : 0.13 * nearness(ve.x, ve.z, 70),
    t = audio.currentTime,
    d = own ? 0.42 : 0.3,
    k = ve.type.key,
    f = k == 'bus' ? [185, 233] : k == 'van' ? [311, 392] : k == 'klein' ? [466, 587] : [392, 494];
  if (vol < 0.004) return;
  for (let q of f) {
    tone(sfxBus, 'sawtooth', q, t, d, vol * 0.5, { hold: 1, lp: 2100, a: 0.015 });
    tone(sfxBus, 'square', q, t, d, vol * 0.28, { hold: 1, lp: 1500, a: 0.015 });
  }
}
export function sfxDoor() {
  if (!playing()) return;
  let t = audio.currentTime;
  burst(sfxBus, t, 0.12, 0.3, 'lowpass', 420);
  tone(sfxBus, 'sine', 110, t, 0.1, 0.25, { to: 55 });
  burst(sfxBus, t + 0.03, 0.05, 0.08, 'highpass', 2500);
}
export function sfxBump(s) {
  let now = performance.now();
  if (!playing() || now - bumpLast < 350) return;
  bumpLast = now;
  let t = audio.currentTime,
    w = Math.min(1, s / 12);
  burst(sfxBus, t, 0.18, 0.2 + 0.4 * w, 'lowpass', 500);
  tone(sfxBus, 'sine', 95, t, 0.14, 0.3 * w + 0.1, { to: 42 });
}
// Kirchenglocke: unharmonische Teiltöne mit langem Ausklang
export function bell(f, at, vol) {
  for (let [r, w, d] of [
    [0.5, 0.5, 5],
    [1, 0.55, 3.6],
    [1.19, 0.4, 2.8],
    [1.5, 0.25, 2.2],
    [2, 0.42, 2],
    [2.66, 0.16, 1.1],
    [3.01, 0.12, 0.8],
  ]) {
    tone(sfxBus, 'sine', f * r, at, 0.02, vol * w, { r: d, a: 0.004 });
  }
  burst(sfxBus, at, 0.04, vol * 0.25, 'bandpass', f * 5, 2);
}
export function chirp() {
  let t = audio.currentTime,
    f = 2600 + Math.random() * 1700,
    n = 2 + Math.floor(Math.random() * 5),
    w = 0.006 + Math.random() * 0.01;
  for (let i = 0; i < n; i++)
    tone(sfxBus, 'sine', f * (1 + Math.random() * 0.12), t + i * 0.11, 0.05, w, {
      to: f * (0.75 + Math.random() * 0.5),
      r: 0.03,
    });
}
// Zehnmal je Sekunde die Klänge dem Spiel anpassen
export function soundTick() {
  if (!audio) return;
  let still = archive.open || starting || settings.open || !document.getElementById('big').hidden,
    at = audio.currentTime;
  if (audio.state != 'running') return;
  let quiet = !!game.ride?.type.standing;
  rentalScooters.hum(quiet && !still);
  if (game.ride && !still && !quiet)
    setEngine(engine, game.ride.type, game.v, key('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown') ? 1 : 0, 1);
  else hush(engine);
  tyreHum.g.gain.setTargetAtTime(
    game.ride && !still ? Math.min(0.06, Math.max(0, Math.abs(game.slide) - 1.6) * 0.03) : 0,
    at,
    0.06,
  );
  roadHum.g.gain.setTargetAtTime(game.ride && !still ? Math.min(0.03, Math.abs(game.v) * 0.002) : 0, at, 0.1);
  // Das nächste fremde Fahrzeug leise mitbrummen lassen
  let best = null,
    loud = 0;
  if (!still)
    for (let ve of fleet)
      if (ve.ai && !ve.rail) {
        let l = nearness(ve.x, ve.z, 55);
        if (l > loud) {
          loud = l;
          best = ve;
        }
      }
  if (best) setEngine(others, best.type, best.v * 1.3, 0, loud * (game.ride ? 0.4 : 0.85));
  else hush(others);
  // Schritte im Takt der Beine
  if (!game.ride && !still && !hop && swingLeg > 0.2) {
    let m = Math.floor(stride / PI);
    if (m !== stepMark) {
      stepMark = m;
      burst(sfxBus, at, 0.06, 0.05 + swingLeg * 0.05, 'bandpass', 500 + Math.random() * 350, 1.1);
      burst(sfxBus, at + 0.02, 0.03, 0.018, 'highpass', 2400);
    }
  }
  // Glocken im Stiftsbezirk, Vögel am Tag
  let far = hypot(game.x - 66, game.z - 112);
  if (far < 175 && at > bellNext && !still) {
    let vol = 0.17 * (1 - far / 190) ** 1.5 + 0.012,
      n = 6 + Math.floor(Math.random() * 5),
      low = Math.random() < 0.5;
    for (let i = 0; i < n; i++)
      bell(
        low ? [147, 175][i % 2] : [175, 220, 147][i % 3],
        at + 0.4 + i * (low ? 1.5 : 1.05),
        vol * (0.8 + Math.random() * 0.2),
      );
    bellNext = at + n * 1.5 + 40 + Math.random() * 35;
  }
  if (at > birdNext && !still) {
    birdNext = at + 2 + Math.random() * 9;
    chirp();
  }
  if (typeof radioTick === 'function') radioTick(still || quiet);
}
export function setSound(on) {
  soundOn = on;
  localStorage.setItem('sangal.ton', on ? 'an' : 'aus');
  soundLabel();
  if (on) startAudio();
  if (audio) on ? audio.resume() : audio.suspend();
}
export function setup() {
  try {
    Object.assign(volume, JSON.parse(localStorage.getItem('sangal.laut') || '{}'));
  } catch {}
  phone = document.documentElement.classList.contains('touch');
  masterBase = phone ? 1.5 : 0.8;
  audio = null;
  soundOn = localStorage.getItem('sangal.ton') !== 'aus';
  engine = null;
  others = null;
  bellNext = 0;
  birdNext = 0;
  stepMark = 0;
  soundButton = document.createElement('button');
  soundButton.id = 'soundTrigger';
  document.body.append(soundButton);
  soundLabel();
  tyreHum = null;
  roadHum = null;
  bumpLast = 0;
  setInterval(soundTick, 70);
  soundButton.onclick = () => {
    setSound(!soundOn);
    say(soundOn ? 'Ton an' : 'Ton aus');
    soundButton.blur();
  };
  for (let e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(e, startAudio, true);
  addEventListener('keydown', (e) => {
    if (e.code == 'KeyN' && !e.repeat) soundButton.onclick();
  });
  document.addEventListener('visibilitychange', () => {
    if (audio) document.hidden || !soundOn ? audio.suspend() : audio.resume().catch(() => {});
  });
}
