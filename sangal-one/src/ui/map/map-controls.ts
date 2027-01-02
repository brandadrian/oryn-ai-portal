import { MapGesture } from '../../domain/map/map-gesture';
import { pointOnCanvas, type CanvasPoint, type MapView } from '../../domain/map/map-view';
import type { Point } from '../../shared/geometry';

const ZOOM_PER_WHEEL_STEP = 0.0016;

export interface MapActions {
  redraw: () => void;
  jumpTo: (place: Point) => void;
}

/** Dragging, zooming and tapping on the large map, by mouse and by touch. */
export function attachMapControls(canvas: HTMLCanvasElement, view: MapView, actions: MapActions): void {
  const gesture = new MapGesture(view);
  const pointOf = ({ clientX, clientY }: MouseEvent): CanvasPoint =>
    pointOnCanvas({ x: clientX, y: clientY }, canvas.getBoundingClientRect(), canvas);
  canvas.style.touchAction = 'none';
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    view.zoom(Math.exp(-event.deltaY * ZOOM_PER_WHEEL_STEP), pointOf(event));
    actions.redraw();
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // The finger was lifted in the meantime
    }
    gesture.press(event.pointerId, pointOf(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    if (gesture.move(event.pointerId, pointOf(event))) actions.redraw();
  });
  canvas.addEventListener('pointerup', (event) => {
    if (gesture.release(event.pointerId)) actions.jumpTo(view.placeAt(pointOf(event)));
  });
  canvas.addEventListener('pointercancel', (event) => {
    gesture.cancel(event.pointerId);
  });
}
