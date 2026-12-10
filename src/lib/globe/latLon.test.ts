import type { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { latLonToVector3 } from "./latLon";

// cos(90°) is about 6e-17 rather than 0, and some axes come out as -0, which
// toEqual tells apart from 0, so compare each component with toBeCloseTo.
const DIGITS = 10;

const expectVector = (actual: Vector3, [x, y, z]: [number, number, number]) => {
  expect(actual.x).toBeCloseTo(x, DIGITS);
  expect(actual.y).toBeCloseTo(y, DIGITS);
  expect(actual.z).toBeCloseTo(z, DIGITS);
};

describe("latLonToVector3", () => {
  it("puts the north pole at +y whatever the longitude", () => {
    for (const lon of [-180, -45, 0, 30, 120]) {
      expectVector(latLonToVector3(90, lon), [0, 1, 0]);
    }
  });

  it("puts the south pole at -y", () => {
    expectVector(latLonToVector3(-90, 60), [0, -1, 0]);
  });

  it("faces longitude 0 on the equator towards +z", () => {
    expectVector(latLonToVector3(0, 0), [0, 0, 1]);
  });

  it("puts 90°E at +x and 90°W at -x", () => {
    expectVector(latLonToVector3(0, 90), [1, 0, 0]);
    expectVector(latLonToVector3(0, -90), [-1, 0, 0]);
  });

  it("puts 180° at -z, the same point from either side of the date line", () => {
    expectVector(latLonToVector3(0, 180), [0, 0, -1]);
    expectVector(latLonToVector3(0, -180), [0, 0, -1]);
  });

  it("repeats every 360° of longitude", () => {
    const a = latLonToVector3(35.76, -5.83);
    const b = latLonToVector3(35.76, 354.17);
    expectVector(b, [a.x, a.y, a.z]);
  });

  it("raises a point with its latitude alone", () => {
    // sin(30°) = 0.5 exactly in the maths; the float result is within 1e-16.
    for (const lon of [-150, 0, 75]) {
      expect(latLonToVector3(30, lon).y).toBeCloseTo(0.5, DIGITS);
    }
  });

  it("keeps every point at the given radius", () => {
    const points: [number, number][] = [
      [35.76, -5.83],
      [21.42, 39.83],
      [28.61, 77.21],
      [24.87, 118.68],
      [-33.9, 151.2],
      [66.5, -175],
    ];
    for (const [lat, lon] of points) {
      expect(latLonToVector3(lat, lon).length()).toBeCloseTo(1, DIGITS);
      expect(latLonToVector3(lat, lon, 2.5).length()).toBeCloseTo(2.5, DIGITS);
    }
  });

  it("scales every component with the radius", () => {
    const unit = latLonToVector3(21.42, 39.83);
    const scaled = latLonToVector3(21.42, 39.83, 2);
    expectVector(scaled, [unit.x * 2, unit.y * 2, unit.z * 2]);
  });

  it("places Tangier west of the prime meridian and towards the viewer", () => {
    const tangier = latLonToVector3(35.76, -5.83);
    expect(tangier.x).toBeLessThan(0);
    expect(tangier.y).toBeGreaterThan(0);
    expect(tangier.z).toBeGreaterThan(0);
  });

  it("returns a new vector on each call", () => {
    expect(latLonToVector3(0, 0)).not.toBe(latLonToVector3(0, 0));
  });
});
