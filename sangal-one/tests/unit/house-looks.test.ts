import { describe, expect, test } from 'vitest';
import { readHouseLook } from '../../src/world/building-kit/house-look';
import { readDistrictHouse, toQuarterLook } from '../../src/world/places/place-kit/house-looks';

describe('looks of described houses', () => {
  test('what is missing in a house of the old town does not hide the invented style', () => {
    const look = readHouseLook({ color: '#ff0000' });
    expect(look).toEqual({ color: 0xff0000 });
    expect('stone' in look).toBe(false);
  });

  test('colours of a house in the districts become numbers, those of signs stay text', () => {
    const look = readDistrictHouse({
      color: '#010203',
      roofColor: '#0000ff',
      signColor: '#123456',
      hasShop: true,
    });
    expect(look).toEqual({ wall: 0x010203, roof: 0xff, signColor: '#123456', hasShop: true });
    expect(Object.keys(look)).not.toContain('shutter');
  });

  test('a house can be described without shutters', () => {
    expect(readDistrictHouse({ shutter: null }).shutter).toBeNull();
    expect(readDistrictHouse({ shutter: '#00ff00' }).shutter).toBe(0x00ff00);
  });

  test('an oriel keeps its form and gets colours as numbers', () => {
    const { oriel } = readDistrictHouse({
      oriel: {
        at: 0,
        width: 2,
        floors: 1,
        body: '#000001',
        trim: '#000002',
        panel: ['feld', '#000000', '#ffffff'],
        roof: 'hip',
        roofColor: '#000003',
      },
    });
    expect(oriel).toMatchObject({
      body: 1,
      trim: 2,
      roofColor: 3,
      roof: 'hip',
      panel: ['feld', '#000000', '#ffffff'],
    });
  });

  test('walls and roof are separated from the style of the facade', () => {
    expect(toQuarterLook({ hide: true })).toMatchObject({ isHidden: true, hasShingles: false, style: {} });
    expect(toQuarterLook({ wall: 1, roof: 2, shingle: true, floors: 3 })).toEqual({
      isHidden: false,
      wallColor: 1,
      roofColor: 2,
      hasShingles: true,
      style: { floors: 3 },
    });
  });
});
