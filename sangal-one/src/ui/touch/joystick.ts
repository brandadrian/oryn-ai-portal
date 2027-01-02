import {
  CENTRE,
  deflectionAt,
  isRunning,
  steeringKeys,
  walkingDirection,
  type Deflection,
} from '../../domain/controls/joystick';
import { stopEvent } from './stop-event';
import type { VirtualKeys } from './virtual-keys';

/** How far the knob follows the thumb, as a share of the radius */
const KNOB_TRAVEL = 0.62;
const RUN_KEY = 'ShiftLeft';

export interface JoystickHost {
  isDriving: () => boolean;
  onWalk: (direction: Deflection) => void;
}

/** On foot it works in every direction without steps and runs at its edge, in a vehicle like the keys W, A, S and D. */
export function attachJoystick(
  stick: HTMLElement,
  knob: HTMLElement,
  keys: VirtualKeys,
  host: JoystickHost,
): void {
  let pointer: number | null = null;
  let runs = false;
  const run = (isOn: boolean) => {
    runs = isOn;
    stick.classList.toggle('run', isOn);
    if (isOn) keys.press(RUN_KEY);
    else keys.release(RUN_KEY);
  };
  const steer = (deflection: Deflection) => {
    host.onWalk(walkingDirection(deflection));
    run(!host.isDriving() && isRunning(deflection, runs));
    for (const [code, isDown] of steeringKeys(host.isDriving() ? deflection : CENTRE)) {
      if (isDown) keys.press(code);
      else keys.release(code);
    }
  };
  const follow = (event: PointerEvent) => {
    stopEvent(event);
    const { left, top, width } = stick.getBoundingClientRect();
    const radius = width / 2;
    const deflection = deflectionAt({ x: event.clientX, y: event.clientY }, { left, top, radius });
    const [right, down] = deflection.map((share) => share * radius * KNOB_TRAVEL);
    knob.style.transform = `translate(${right ?? 0}px,${down ?? 0}px)`;
    steer(deflection);
  };
  const letGo = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    knob.style.transform = '';
    steer(CENTRE);
  };
  stick.addEventListener('pointerdown', (event) => {
    pointer = event.pointerId;
    stick.setPointerCapture(pointer);
    follow(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === pointer) follow(event);
  });
  stick.addEventListener('pointerup', letGo);
  stick.addEventListener('pointercancel', letGo);
}
