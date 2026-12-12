import { describe, expect, it } from "vitest";
import {
  GLOBE_FACING,
  GLOBE_LAND_POINTS,
  GLOBE_ROUTE_BRIGHTNESS,
  GLOBE_ROUTE_POINTS,
} from "./globe";

const radiusAt = (points: Float32Array, i: number) =>
  Math.hypot(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);

describe("globe data", () => {
  it("has land points on the unit sphere", () => {
    expect(GLOBE_LAND_POINTS.length % 3).toBe(0);

    for (let i = 0; i < GLOBE_LAND_POINTS.length / 3; i++) {
      expect(radiusAt(GLOBE_LAND_POINTS, i)).toBeCloseTo(1, 3);
    }
  });

  it("keeps the route on or just above the surface, like the design draft's", () => {
    // The draft lifts its longest leg by about 0.05; anything past 0.08 is a
    // route standing off the globe.
    for (let i = 0; i < GLOBE_ROUTE_POINTS.length / 3; i++) {
      const radius = radiusAt(GLOBE_ROUTE_POINTS, i);

      expect(radius).toBeGreaterThan(0.999);
      expect(radius).toBeLessThan(1.08);
    }
  });

  it("gives every station that shows the globe a route brightness", () => {
    expect(Object.keys(GLOBE_ROUTE_BRIGHTNESS).sort()).toEqual(
      Object.keys(GLOBE_FACING).sort(),
    );
  });

  it("faces the points the design draft names", () => {
    expect(GLOBE_FACING.tangier).toEqual({ lat: 28, lon: 12 });
    expect(GLOBE_FACING.fez).toEqual({ lat: 20, lon: 42 });
  });
});
