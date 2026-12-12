import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getGlobeFacing } from "./facing";
import { latLonToVector3 } from "./latLon";

const DIGITS = 10;

const PLACES: [string, number, number][] = [
  ["Tangier", 35.76, -5.83],
  ["Quanzhou", 24.87, 118.68],
  ["Cape Town", -33.92, 18.42],
  ["the origin of latitude and longitude", 0, 0],
  ["near the date line", 10, 179.5],
];

/** Where `lat`, `lon` ends up once the globe is turned to face (`faceLat`, `faceLon`). */
const seen = (faceLat: number, faceLon: number, lat: number, lon: number) =>
  latLonToVector3(lat, lon).applyQuaternion(getGlobeFacing(faceLat, faceLon));

describe("getGlobeFacing", () => {
  it.each(PLACES)("brings %s to the centre, facing +Z", (_name, lat, lon) => {
    const centre = seen(lat, lon, lat, lon);

    expect(centre.x).toBeCloseTo(0, DIGITS);
    expect(centre.y).toBeCloseTo(0, DIGITS);
    expect(centre.z).toBeCloseTo(1, DIGITS);
  });

  it.each(PLACES)("puts places north of %s above it", (_name, lat, lon) => {
    const north = seen(lat, lon, lat + 5, lon);

    expect(north.x).toBeCloseTo(0, DIGITS);
    expect(north.y).toBeGreaterThan(0);
  });

  it.each(PLACES)("puts places east of %s to its right", (_name, lat, lon) => {
    const east = seen(lat, lon, lat, lon + 5);

    expect(east.x).toBeGreaterThan(0);
  });

  it("is no turn at all for (0, 0), which already faces +Z with north up", () => {
    const q = getGlobeFacing(0, 0);

    expect(q.x).toBeCloseTo(0, DIGITS);
    expect(q.y).toBeCloseTo(0, DIGITS);
    expect(q.z).toBeCloseTo(0, DIGITS);
    expect(Math.abs(q.w)).toBeCloseTo(1, DIGITS);
  });

  it("is a unit quaternion", () => {
    for (const [, lat, lon] of PLACES) {
      expect(getGlobeFacing(lat, lon).length()).toBeCloseTo(1, DIGITS);
    }
  });

  it("keeps the globe unmirrored: it turns, never flips", () => {
    // A rotation keeps x × y = z, so the turned axes stay right-handed.
    const q = getGlobeFacing(35.76, -5.83);
    const x = new Vector3(1, 0, 0).applyQuaternion(q);
    const y = new Vector3(0, 1, 0).applyQuaternion(q);
    const z = new Vector3(0, 0, 1).applyQuaternion(q);

    expect(x.clone().cross(y).distanceTo(z)).toBeCloseTo(0, DIGITS);
  });

  it("rejects the poles and a latitude that is not a number", () => {
    for (const lat of [90, -90, 91, Number.NaN]) {
      expect(() => getGlobeFacing(lat, 0)).toThrow(RangeError);
      expect(() => getGlobeFacing(lat, 0)).toThrow(String(lat));
    }
  });
});
