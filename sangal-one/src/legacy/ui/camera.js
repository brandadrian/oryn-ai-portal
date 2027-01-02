// SANGAL ONE · Spielfigur (Gehen, Hüpfen) und Kamera dahinter
import { rectDistance } from '../../domain/traffic/vehicle';
import { parts } from '../parts.js';
import { game } from '../core/state.js';

export let hop, hopSpeed, stride, swingLeg, heroTurn, camLag, heroShadow;
export const GRAVITY = 13;
export const HOP = 4.4;
export function startHop() {
  if (!game.drive && !hop) hopSpeed = HOP;
}
export function moveHero(dt, walked, facing) {
  if (parts.scooters.rentalScooters.poseRider(dt)) {
    hop = hopSpeed = 0;
    return;
  }
  if (game.drive) {
    hop = hopSpeed = 0;
    parts.people.hero.group.visible = false;
    return;
  }
  hop += hopSpeed * dt;
  hopSpeed -= GRAVITY * dt;
  if (hop <= 0) hop = hopSpeed = 0;
  let speed = dt ? walked / dt : 0,
    ease = Math.min(1, dt * 10);
  stride += walked * (speed > 5 ? 1.9 : 2.5);
  swingLeg += ((speed > 5 ? 0.85 : speed > 0.2 ? 0.52 : 0) - swingLeg) * ease;
  heroTurn += Math.atan2(Math.sin(facing - heroTurn), Math.cos(facing - heroTurn)) * ease;
  let g = parts.people.hero.group;
  g.position.set(game.x, parts.player.standY() + hop + 0.03 * swingLeg * Math.abs(Math.cos(stride)), game.z);
  g.rotation.set(hop ? 0 : swingLeg * 0.09, Math.PI - game.a + heroTurn, 0, 'YXZ');
  heroShadow.position.y = 0.052 - hop / g.scale.y;
  for (let { hip, knee, arm, s } of parts.people.hero.limbs) {
    hip.rotation.x = hop ? -0.55 - 0.25 * s : swingLeg * s * Math.sin(stride) - 0.1 * swingLeg;
    knee.rotation.x = hop ? 0.95 : 1.25 * swingLeg * Math.max(0, s * Math.cos(stride));
    arm.rotation.x = hop ? -0.7 : -0.8 * swingLeg * s * Math.sin(stride);
  }
}
// Abstand, bei dem zwischen Figur/Auto und Kamera kein Hindernis steht
export function freeDistance(yaw, wanted) {
  let r = 0.22,
    d = 0,
    solid = parts.decks.cameraSolid;
  // Fassadenbilder und Vordächer stehen etwas vor der Wand, darum nach hinten mehr Abstand
  if (solid(game.x - Math.sin(yaw) * 0.8, game.z + Math.cos(yaw) * 0.8)) return 0;
  let shut = (X, Z) =>
    solid(X - Math.sin(yaw) * 0.65, Z + Math.cos(yaw) * 0.65) ||
    solid(X - r, Z - r) ||
    solid(X + r, Z - r) ||
    solid(X - r, Z + r) ||
    solid(X + r, Z + r) ||
    parts.trees.collisions.some(
      ([u, v, k]) => k > 0.5 && Math.hypot(u - X, v - Z) < k + 0.15 && parts.decks.sameLevel(u, v),
    ) ||
    parts.vehicles.fleet.some(
      (o) =>
        o !== game.ride &&
        !o.type.standing &&
        !(game.ride && o.front === game.ride) &&
        parts.decks.sameHeight(o.y) &&
        Math.abs(o.x - X) < 7 &&
        Math.abs(o.z - Z) < 7 &&
        rectDistance(o, X, Z) < 0.25,
    );
  while (d < wanted && !shut(game.x - Math.sin(yaw) * (d + 0.15), game.z + Math.cos(yaw) * (d + 0.15)))
    d += 0.15;
  return Math.min(d, wanted);
}
export function placeCamera(dt, dragging) {
  if (game.passenger && game.busInside) return game.insideCamera();
  if (game.drive && !dragging && Math.abs(game.v) > 1) {
    let k = Math.exp(-dt * 2.5);
    game.carLook *= k;
    let rest = game.ride?.type.standing ? -0.2 : -0.24;
    game.pitch = rest + (game.pitch - rest) * k;
  }
  if (!game.drive) game.carLook = camLag = 0;
  // Im Fahrzeug folgt die Kamera mit leichter Verzögerung
  else {
    camLag += Math.atan2(Math.sin(game.a - game.camHeading), Math.cos(game.a - game.camHeading));
    camLag = Math.max(-0.7, Math.min(0.7, camLag * Math.exp(-dt * 3.2)));
  }
  game.camHeading = game.a;
  let yaw = game.a + game.carLook - camLag,
    free = freeDistance(yaw, game.drive ? game.ride.type.cam + Math.min(1.6, Math.abs(game.v) * 0.08) : 3.8);
  // Hindernis: sofort heran, danach sanft zurück
  game.camDistance =
    free < game.camDistance ? free : game.camDistance + (free - game.camDistance) * Math.min(1, dt * 5);
  // Mit dem Rücken zur Wand: von oben über die Figur schauen
  let d = game.camDistance,
    down = Math.min(game.pitch, -0.1),
    tight = game.drive ? 0 : 1 - d / 3.8;
  // Standing on a scooter: look over the shoulder, as on foot
  if (game.drive && game.ride.type.standing)
    parts.renderer.C.position.set(
      game.x - Math.sin(yaw) * d,
      2.05 + d * 0.2 + Math.max(0, 1 - d / 4) * 0.3,
      game.z + Math.cos(yaw) * d,
    );
  // Nah am Fahrzeug über das Dach schauen
  else if (game.drive) {
    let t = game.ride.type,
      near = Math.max(0, t.hl + 1.3 - d);
    parts.renderer.C.position.set(
      game.x - Math.sin(yaw) * d,
      Math.max(2.15 + d * 0.23, Math.min(t.hgt + 0.9, 2.15 + d * 0.23 + near)),
      game.z + Math.cos(yaw) * d,
    );
  } else
    parts.renderer.C.position.set(
      game.x - Math.sin(yaw) * d * Math.cos(down),
      1.72 + hop * 0.5 + d * (0.07 - Math.sin(down)) + 1.3 * tight,
      game.z + Math.cos(yaw) * d * Math.cos(down),
    );
  parts.renderer.C.position.y = parts.decks.cameraHeight(
    parts.renderer.C.position.x,
    parts.renderer.C.position.z,
    parts.renderer.C.position.y + parts.decks.feet(),
  );
  parts.renderer.C.rotation.set(game.pitch - 0.6 * tight, -yaw, 0, 'YXZ');
  parts.renderer.sky.position.copy(parts.renderer.C.position);
  parts.trees.leafClear.value = d + (game.drive ? game.ride.type.hl + 0.4 : 0.5);
  parts.people.hero.group.visible =
    (!game.drive || !!game.ride.type.standing) && d > (game.drive ? 0.9 : 0.3);
}
export function setup() {
  hop = 0;
  hopSpeed = 0;
  stride = 0;
  swingLeg = 0;
  heroTurn = 0;
  game.camDistance = 0;
  game.carLook = 0;
  camLag = 0;
  game.camHeading = 0;
  heroShadow = parts.people.hero.group.children.find((o) => o.material === parts.people.blob);
}
