// SANGAL ONE · Flüssiges Bild: nur die Stufe niedrig passt sich an, wenn das Gerät nicht nachkommt. Gut und mittel bleiben, wie sie sind
// Schritte: Bildpunkte je CSS-Pixel und Faktor für die Sichtweite der feinen Teile
import { DETAIL, LEVEL } from './levels.js';
import { detailScale } from '../../city/facades.js';
import { C, R, S } from '../renderer.js';
import { hero, people } from '../../people/people.js';

export let qualityStep, shadowTurn, QUALITY, quality;
export function setup() {
  QUALITY =
    LEVEL == 'niedrig'
      ? [
          [1.5, 1],
          [1.25, 1],
          [1, 0.8],
          [0.85, 0.6],
        ]
      : [[DETAIL.pixels, 1]];
  quality = LEVEL == 'niedrig' ? 1 : 0;
  {
    const frames = [];
    let warm = 0,
      tried = null,
      rest = 0,
      ceiling = 0,
      calm = 0;
    function setQuality(n) {
      quality = n;
      let [p, d] = QUALITY[n];
      detailScale.value = d;
      R.setPixelRatio(Math.min(p, window.devicePixelRatio));
      R.setSize(innerWidth, innerHeight);
    }
    qualityStep = (ms) => {
      if (QUALITY.length < 2) return;
      // Ladepausen und Wechsel zwischen Fenstern zählen nicht
      if (ms > 400) {
        frames.length = 0;
        warm = 0;
        return;
      }
      if (warm < 90) {
        warm++;
        return;
      }
      frames.push(ms);
      if (frames.length < 100) return;
      let time = frames.splice(0).reduce((s, v) => s + v, 0) / 100;
      if (rest > 0) {
        rest--;
        return;
      }
      // Der Bildschirm rundet auf 60 oder 30 Bilder, darum zeigt sich der Gewinn oft erst nach mehreren Stufen.
      // Hilft auch die leichteste nicht, liegt die Grenze woanders (zum Beispiel Stromsparmodus mit 30 Bildern): zurück zum schönen Bild
      if (tried) {
        if (tried.time / time > 1.06) tried = null;
        else if (quality == QUALITY.length - 1) {
          setQuality(tried.from);
          tried = null;
          rest = 400;
          return;
        }
      }
      if (time > 21 && quality < QUALITY.length - 1) {
        tried ||= { time, from: quality };
        setQuality(quality + 1);
        ceiling = quality;
        calm = 0;
        rest = 1;
      }
      // Lange ruhig: einmal eine Stufe zurück, aber nie auf eine, die schon zu schwer war
      else if (time < 17.2 && quality > ceiling && ++calm > 12) {
        calm = 0;
        setQuality(quality - 1);
        rest = 1;
      }
    };
    // Drehen des Handys: gleiche Stufe behalten
    window.onresize = () => {
      C.aspect = innerWidth / innerHeight;
      C.updateProjectionMatrix();
      setQuality(quality);
    };
    window.onresize();
    // Schatten in den leichteren Stufen seltener neu zeichnen
    let drawn = -1e9,
      waiting = false;
    shadowTurn = (now) => {
      if (!DETAIL.gap) return;
      if (R.shadowMap.needsUpdate || waiting) {
        if (now - drawn < DETAIL.gap) {
          waiting = true;
          R.shadowMap.needsUpdate = false;
        } else {
          drawn = now;
          waiting = false;
          R.shadowMap.needsUpdate = true;
        }
      }
    };
    // Alles einmal zeichnen, auch was hinter der Kamera liegt: so sind Formen, Bilder und Programme schon auf der Grafikkarte, und beim ersten Blick hängt nichts
    {
      let culled = [];
      S.traverse((o) => {
        if (o.isMesh && o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
      });
      R.render(S, C);
      for (let o of culled) o.frustumCulled = true;
    }
    // Figuren: batchCrowd rechnet nur die sichtbaren, die übrigen kosten so nichts
    // Die Szene selbst bewegt sich nie. Ohne diese Zeile würde jede Lage in jedem Bild neu gerechnet
    S.matrixAutoUpdate = false;
    for (let p of [...people, hero]) p.group.matrixWorldAutoUpdate = false;
  }
}
