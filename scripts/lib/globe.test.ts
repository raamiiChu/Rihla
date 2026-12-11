import { describe, expect, it } from "vitest";
import { latLonToVector3 } from "@/lib/globe/latLon";
import { fibonacciLatLon } from "./globe";

const GOLDEN_ANGLE_DEG = 137.50776405003785;

describe("fibonacciLatLon", () => {
  it("spaces sin(latitude) evenly: count 4 gives 0.75, 0.25, -0.25, -0.75", () => {
    const sines = [0, 1, 2, 3].map((i) => {
      const [lat] = fibonacciLatLon(i, 4);
      return Math.sin((lat * Math.PI) / 180);
    });

    expect(sines[0]).toBeCloseTo(0.75, 10);
    expect(sines[1]).toBeCloseTo(0.25, 10);
    expect(sines[2]).toBeCloseTo(-0.25, 10);
    expect(sines[3]).toBeCloseTo(-0.75, 10);
  });

  it("starts in the north and ends in the south", () => {
    const first = fibonacciLatLon(0, 100)[0];
    const last = fibonacciLatLon(99, 100)[0];

    expect(first).toBeGreaterThan(80);
    expect(last).toBeLessThan(-80);
  });

  it("is mirrored in latitude: point i and point count - 1 - i are opposite", () => {
    for (const i of [0, 1, 7, 49]) {
      expect(fibonacciLatLon(i, 100)[0]).toBeCloseTo(
        -fibonacciLatLon(99 - i, 100)[0],
        10,
      );
    }
  });

  it("keeps every latitude strictly off the poles, even for count 1", () => {
    const [lat] = fibonacciLatLon(0, 1);
    expect(lat).toBe(0);

    for (let i = 0; i < 1000; i++) {
      const [l] = fibonacciLatLon(i, 1000);
      expect(Math.abs(l)).toBeLessThan(90);
    }
  });

  it("starts at longitude 0 and steps one golden angle each time", () => {
    expect(fibonacciLatLon(0, 50)[1]).toBe(0);
    expect(fibonacciLatLon(1, 50)[1]).toBeCloseTo(GOLDEN_ANGLE_DEG, 8);
  });

  it("wraps longitude into [-180, 180)", () => {
    // 2 golden angles is 275.0155°, which wraps to -84.9845°.
    expect(fibonacciLatLon(2, 50)[1]).toBeCloseTo(
      2 * GOLDEN_ANGLE_DEG - 360,
      8,
    );

    for (let i = 0; i < 1000; i++) {
      const [, lon] = fibonacciLatLon(i, 1000);
      expect(lon).toBeGreaterThanOrEqual(-180);
      expect(lon).toBeLessThan(180);
    }
  });

  it("lands on distinct points of the unit sphere", () => {
    const seen = new Set<string>();

    for (let i = 0; i < 500; i++) {
      const [lat, lon] = fibonacciLatLon(i, 500);
      const v = latLonToVector3(lat, lon);

      expect(v.length()).toBeCloseTo(1, 10);
      seen.add(`${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`);
    }

    expect(seen.size).toBe(500);
  });

  it("covers both hemispheres evenly", () => {
    let north = 0;
    for (let i = 0; i < 1000; i++) {
      if (fibonacciLatLon(i, 1000)[0] > 0) north++;
    }

    expect(north).toBe(500);
  });

  it("rejects a count that is not a positive integer", () => {
    for (const count of [0, -3, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => fibonacciLatLon(0, count)).toThrow(RangeError);
      expect(() => fibonacciLatLon(0, count)).toThrow(String(count));
    }
  });

  it("rejects an index outside [0, count) or not an integer", () => {
    for (const index of [-1, 10, 11, 0.5, Number.NaN]) {
      expect(() => fibonacciLatLon(index, 10)).toThrow(RangeError);
      expect(() => fibonacciLatLon(index, 10)).toThrow(String(index));
    }
  });
});
