import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { joinArcs } from "./route";

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

const SEGMENTS = 4;
const LIFT = 0.3;

/** The `i`-th point of a flat `[x0, y0, z0, …]` array. */
const pointAt = (points: Float32Array, i: number) =>
  new Vector3(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);

const expectPoint = (actual: Vector3, expected: Vector3) => {
  expect(actual.distanceTo(expected)).toBeCloseTo(0, 5);
};

describe("joinArcs", () => {
  it("gives 1 + (n - 1) * segments points, joins not repeated", () => {
    expect(joinArcs([X, Y], SEGMENTS, LIFT)).toHaveLength((1 + SEGMENTS) * 3);
    expect(joinArcs([X, Y, Z], SEGMENTS, LIFT)).toHaveLength(
      (1 + 2 * SEGMENTS) * 3,
    );
    expect(joinArcs([X, Y, Z, X], 8, LIFT)).toHaveLength((1 + 3 * 8) * 3);
  });

  it("starts at the first end and finishes at the last", () => {
    const points = joinArcs([X, Y, Z], SEGMENTS, LIFT);

    expectPoint(pointAt(points, 0), X);
    expectPoint(pointAt(points, 2 * SEGMENTS), Z);
  });

  it("passes through every end, on the surface", () => {
    const points = joinArcs([X, Y, Z], SEGMENTS, LIFT);

    expectPoint(pointAt(points, SEGMENTS), Y);
    expect(pointAt(points, SEGMENTS).length()).toBeCloseTo(1, 5);
  });

  it("lifts the middle of an arc by 1 + lift * angle", () => {
    // X to Y is a quarter turn: π/2 radians.
    const points = joinArcs([X, Y], SEGMENTS, LIFT);

    expect(pointAt(points, SEGMENTS / 2).length()).toBeCloseTo(
      1 + LIFT * (Math.PI / 2),
      5,
    );
  });

  it("lifts a longer leg higher than a shorter one", () => {
    const near = new Vector3(Math.cos(0.2), Math.sin(0.2), 0);
    const far = new Vector3(Math.cos(2), Math.sin(2), 0);

    const short = joinArcs([X, near], SEGMENTS, LIFT);
    const long = joinArcs([X, far], SEGMENTS, LIFT);

    expect(pointAt(long, SEGMENTS / 2).length()).toBeGreaterThan(
      pointAt(short, SEGMENTS / 2).length(),
    );
  });

  it("keeps the second leg's own lift, not the first's", () => {
    // X to Y is π/2, Y to the point 0.2 rad further on is only 0.2.
    const next = new Vector3(0, Math.cos(0.2), Math.sin(0.2));
    const points = joinArcs([X, Y, next], SEGMENTS, LIFT);

    expect(pointAt(points, SEGMENTS + SEGMENTS / 2).length()).toBeCloseTo(
      1 + LIFT * 0.2,
      5,
    );
  });

  it("never repeats a point where two arcs meet", () => {
    const points = joinArcs([X, Y, Z], SEGMENTS, LIFT);

    for (let i = 1; i < points.length / 3; i++) {
      expect(
        pointAt(points, i).distanceTo(pointAt(points, i - 1)),
      ).toBeGreaterThan(0);
    }
  });

  it("repeats the point across equal neighbours", () => {
    const points = joinArcs([X, Y, Y], SEGMENTS, LIFT);

    expect(points).toHaveLength((1 + 2 * SEGMENTS) * 3);
    for (let i = SEGMENTS; i <= 2 * SEGMENTS; i++) {
      expectPoint(pointAt(points, i), Y);
    }
  });

  it("throws the antipodal RangeError from the arc", () => {
    expect(() => joinArcs([X, new Vector3(-1, 0, 0)], SEGMENTS, LIFT)).toThrow(
      RangeError,
    );
  });

  it("needs at least two ends", () => {
    // @ts-expect-error a single end is not enough
    const one: Parameters<typeof joinArcs>[0] = [X];

    expect(() => joinArcs(one, SEGMENTS, LIFT)).toThrow(RangeError);
    expect(() => joinArcs(one, SEGMENTS, LIFT)).toThrow("1");
  });
});
