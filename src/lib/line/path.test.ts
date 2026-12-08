import { LineCurve3, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { buildRailLUT } from "@/lib/camera/rail";
import { type PathAheadOptions, samplePathAhead } from "./path";

/**
 * A straight, level rail 100 long, heading along −Z: u maps to z = −100u, and
 * the up is the world's everywhere. 101 samples put one on every hundredth.
 */
const LEVEL_LUT = buildRailLUT(
  new LineCurve3(new Vector3(0, 0, 0), new Vector3(0, 0, -100)),
  101,
);

/**
 * A straight rail climbing 1 in 2. Its up is the world's up made
 * perpendicular to the tangent (0, 1, −2)/√5: (0, 2, 1)/√5.
 */
const SLOPE_LUT = buildRailLUT(
  new LineCurve3(new Vector3(0, 0, 0), new Vector3(0, 50, -100)),
  101,
);
const SLOPE_UP = new Vector3(0, 2, 1).normalize();

const options = (overrides: Partial<PathAheadOptions>): PathAheadOptions => ({
  start: 0,
  length: 0.5,
  drop: 0,
  ...overrides,
});

const pointAt = (points: Float32Array, i: number) =>
  new Vector3().fromArray(points, i * 3);

describe("samplePathAhead", () => {
  it("returns out itself", () => {
    const out = new Float32Array(5 * 3);
    expect(samplePathAhead(LEVEL_LUT, 0, options({}), out)).toBe(out);
  });

  it("spreads the points evenly from u + start over length", () => {
    // u 0.25 + start 0.125 = 0.375, then 0.5 over four steps of 0.125.
    const out = new Float32Array(5 * 3);
    samplePathAhead(LEVEL_LUT, 0.25, options({ start: 0.125 }), out);

    [0.375, 0.5, 0.625, 0.75, 0.875].forEach((pointU, i) => {
      const point = pointAt(out, i);
      expect(point.x).toBeCloseTo(0, 5);
      expect(point.y).toBeCloseTo(0, 5);
      expect(point.z).toBeCloseTo(-100 * pointU, 3);
    });
  });

  it("reads between the LUT's samples", () => {
    // 0.005 falls halfway between the samples at 0 and 0.01.
    const out = new Float32Array(2 * 3);
    samplePathAhead(LEVEL_LUT, 0.005, options({ length: 0.5 }), out);
    expect(pointAt(out, 0).z).toBeCloseTo(-0.5, 4);
    expect(pointAt(out, 1).z).toBeCloseTo(-50.5, 4);
  });

  it("drops the path below a level rail", () => {
    const out = new Float32Array(3 * 3);
    samplePathAhead(LEVEL_LUT, 0, options({ drop: 2 }), out);
    for (let i = 0; i < 3; i++) {
      expect(pointAt(out, i).y).toBeCloseTo(-2, 5);
    }
  });

  it("drops along the rail's up, not the world's, on a slope", () => {
    const out = new Float32Array(3 * 3);
    samplePathAhead(SLOPE_LUT, 0.25, options({ drop: 2 }), out);

    // Where the rail itself is at u = 0.25: a quarter of the way to (0, 50, −100).
    const railPoint = new Vector3(0, 12.5, -25);
    const offset = pointAt(out, 0).sub(railPoint);
    const expected = SLOPE_UP.clone().multiplyScalar(-2);

    expect(offset.x).toBeCloseTo(expected.x, 4);
    expect(offset.y).toBeCloseTo(expected.y, 4);
    expect(offset.z).toBeCloseTo(expected.z, 4);
  });

  it("gathers the points at the end of the rail past it", () => {
    // 0.75 to 1.25: the points from u 1 on all sit at the rail's end.
    const out = new Float32Array(5 * 3);
    samplePathAhead(LEVEL_LUT, 0.75, options({ length: 0.5 }), out);

    expect(pointAt(out, 1).z).toBeCloseTo(-87.5, 3);
    for (const i of [2, 3, 4]) {
      expect(pointAt(out, i).z).toBeCloseTo(-100, 3);
    }
  });

  it("gathers the points at the start of the rail before it", () => {
    // −0.25 to 0.25: the first points all sit at the rail's start.
    const out = new Float32Array(5 * 3);
    samplePathAhead(LEVEL_LUT, -0.25, options({ length: 0.5 }), out);

    for (const i of [0, 1, 2]) {
      expect(pointAt(out, i).z).toBeCloseTo(0, 3);
    }
    expect(pointAt(out, 4).z).toBeCloseTo(-25, 3);
  });

  it("writes only finite numbers", () => {
    const out = new Float32Array(64 * 3);
    samplePathAhead(SLOPE_LUT, 0.9, options({ drop: 1 }), out);
    expect(out.every(Number.isFinite)).toBe(true);
  });

  it("throws RangeError when out holds fewer than two points", () => {
    expect(() =>
      samplePathAhead(LEVEL_LUT, 0, options({}), new Float32Array(3)),
    ).toThrow(RangeError);
  });

  it("throws RangeError when out does not hold whole points", () => {
    expect(() =>
      samplePathAhead(LEVEL_LUT, 0, options({}), new Float32Array(7)),
    ).toThrow(RangeError);
  });
});
