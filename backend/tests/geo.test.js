import test from 'node:test';
import assert from 'node:assert/strict';
import { EARTH_RADIUS_METERS, haversineDistanceMeters, validCoordinates } from '../src/utils/geo.js';

test('coordinates validate numeric latitude and longitude bounds', () => {
  assert.equal(validCoordinates(0, 0), true);
  assert.equal(validCoordinates(-90, 180), true);
  assert.equal(validCoordinates(91, 0), false);
  assert.equal(validCoordinates(0, -181), false);
  assert.equal(validCoordinates(Number.NaN, 0), false);
});

test('distance is zero at the same point and symmetric', () => {
  assert.equal(haversineDistanceMeters(13.0827, 80.2707, 13.0827, 80.2707), 0);
  const distance = haversineDistanceMeters(0, 0, 0, 1);
  assert.ok(Math.abs(distance - Math.PI / 180 * EARTH_RADIUS_METERS) < 0.01);
  assert.equal(distance, haversineDistanceMeters(0, 1, 0, 0));
});
