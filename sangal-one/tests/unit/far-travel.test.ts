import { describe, expect, it, vi } from 'vitest';
import { FarTravel, type FarTravelWorld } from '../../src/app/travel/far-travel';

const AREA = { west: -1000, east: 1000, north: -1000, south: 1000 };

function createWorld(changes: Partial<FarTravelWorld> = {}) {
  return {
    area: AREA,
    loadAround: vi.fn(() => Promise.resolve()),
    nearestOutside: vi.fn<FarTravelWorld['nearestOutside']>((place) => place),
    setTarget: vi.fn<FarTravelWorld['setTarget']>(),
    onDeparture: vi.fn(),
    onArrival: vi.fn(),
    onFailure: vi.fn(),
    ...changes,
  };
}

describe('FarTravel', () => {
  it('arrives at the place and forgets the target', async () => {
    const setTarget = vi.fn<FarTravelWorld['setTarget']>();
    const world = createWorld({ setTarget });
    const then = vi.fn();
    await new FarTravel(world).go({ x: 300, z: 400 }, then);
    expect(world.onArrival).toHaveBeenCalledExactlyOnceWith({ x: 300, z: 400 });
    expect(setTarget.mock.calls).toEqual([[{ x: 300, z: 400 }], [null]]);
    expect(then).toHaveBeenCalledOnce();
  });

  it('stays away from the edge of the city', async () => {
    const world = createWorld();
    await new FarTravel(world).go({ x: 5000, z: -5000 });
    expect(world.onArrival).toHaveBeenCalledWith({ x: 760, z: -760 });
  });

  it('goes exactly to a place that was walked on, also at the edge', async () => {
    const world = createWorld();
    await new FarTravel(world).go({ x: 990, z: -990 }, undefined, true);
    expect(world.onArrival).toHaveBeenCalledWith({ x: 990, z: -990 });
  });

  it('only arrives at the last one of two targets', async () => {
    const world = createWorld();
    const travel = new FarTravel(world);
    await Promise.all([travel.go({ x: 1, z: 1 }), travel.go({ x: 2, z: 2 })]);
    expect(world.onArrival).toHaveBeenCalledExactlyOnceWith({ x: 2, z: 2 });
  });

  it('loads again if the ground is missing, and gives up after four attempts', async () => {
    const world = createWorld({ nearestOutside: () => null });
    await new FarTravel(world).go({ x: 1, z: 1 });
    expect(world.loadAround).toHaveBeenCalledTimes(4);
    expect(world.onFailure).toHaveBeenCalledOnce();
    expect(world.onArrival).not.toHaveBeenCalled();
  });
});
