import type { BufferGeometry } from 'three';
import { expect, test } from 'vitest';
import type { RoadVehicle } from '../../src/app/traffic/road-vehicle';
import {
  createTrainControls,
  type RideControls,
  type TrainControls,
} from '../../src/app/transit/train-controls';
import { createTrainBuilder } from '../../src/world/vehicles/train-builder';

const train = { rail: { run: { ref: 'S21' } } } as unknown as RoadVehicle;
const bus = {} as RoadVehicle;

function setUp(place: { passenger?: RoadVehicle; near?: RoadVehicle }) {
  const calls: string[] = [];
  const noting = (owner: string) =>
    new Proxy({}, { get: (_target, name) => () => void calls.push(`${owner}.${String(name)}`) });
  const controls = createTrainControls({
    bus: noting('bus') as RideControls,
    ride: noting('train') as TrainControls['ride'],
    passenger: () => place.passenger ?? null,
    nearTrain: () => place.near ?? null,
    rideText: () => '',
  });
  return { calls, controls };
}

test('in a train the keys are for the train', () => {
  const { calls, controls } = setUp({ passenger: train });
  controls.askOff();
  controls.rideAlong(1);
  controls.secondRide();
  controls.insideCamera(0.02);
  expect(calls).toEqual(['train.askOff', 'train.toggleView', 'train.placeView']);
});

test('in a bus everything goes on to the bus', () => {
  const { calls, controls } = setUp({ passenger: bus });
  controls.askOff();
  controls.rideAlong(1);
  controls.secondRide();
  controls.insideCamera(0.02);
  expect(calls).toEqual(['bus.askOff', 'bus.rideAlong', 'bus.secondRide', 'bus.insideCamera']);
});

test('next to a train both keys get in and the second button is hidden', () => {
  const { calls, controls } = setUp({ near: train });
  controls.secondRide();
  controls.boardBus(bus);
  const second = { style: { display: 'block' } } as HTMLElement;
  controls.busButtons(second, second);
  expect(calls).toEqual(['train.board', 'bus.boardBus', 'bus.busButtons']);
  expect(second.style.display).toBe('none');
});

test('boxes of a train are given as a row of numbers', () => {
  const builder = createTrainBuilder();
  builder.block(0xffffff, 1, 2, 3, 2, 4, 6);
  const geometry = builder.done() as BufferGeometry;
  geometry.computeBoundingBox();
  expect(geometry.boundingBox?.min.toArray()).toEqual([0, 0, 0]);
  expect(geometry.boundingBox?.max.toArray()).toEqual([2, 4, 6]);
});
