import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { Placement } from "@/lib/camera/placement";
import { placePoints } from "./place";

const Z_AXIS = new Vector3(0, 0, 1);

/** A placement that leaves every point where it is. */
const identity = (): Placement => ({
  position: new Vector3(),
  quaternion: new Quaternion(),
  scale: 1,
});

/** A quarter turn anticlockwise about +Z: (1, 0, 0) goes to (0, 1, 0). */
const quarterTurn = () =>
  new Quaternion().setFromAxisAngle(Z_AXIS, Math.PI / 2);

const expectPoints = (actual: Float32Array, expected: number[]) => {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((value, i) => {
    expect(actual[i]).toBeCloseTo(value, 5);
  });
};

describe("placePoints", () => {
  it("leaves points where they are under the identity placement", () => {
    const points = new Float32Array([1, 2, 3, -4, 5, -6]);
    expectPoints(placePoints(points, identity()), [1, 2, 3, -4, 5, -6]);
  });

  it("scales about the origin", () => {
    const points = new Float32Array([1, -2, 0.5]);
    expectPoints(placePoints(points, { ...identity(), scale: 4 }), [4, -8, 2]);
  });

  it("rotates by the quaternion", () => {
    const points = new Float32Array([1, 0, 0, 0, 1, 0]);
    expectPoints(
      placePoints(points, { ...identity(), quaternion: quarterTurn() }),
      [0, 1, 0, -1, 0, 0],
    );
  });

  it("moves by the position", () => {
    const points = new Float32Array([1, 2, 3]);
    expectPoints(
      placePoints(points, { ...identity(), position: new Vector3(10, 20, 30) }),
      [11, 22, 33],
    );
  });

  it("scales, then rotates, then moves", () => {
    // (1, 0, 0) → scale 2 → (2, 0, 0) → quarter turn → (0, 2, 0) → move.
    // Moving first would scale the position too; rotating last would swing it.
    const placement: Placement = {
      position: new Vector3(10, 0, 0),
      quaternion: quarterTurn(),
      scale: 2,
    };
    expectPoints(
      placePoints(new Float32Array([1, 0, 0]), placement),
      [10, 2, 0],
    );
  });

  it("returns a new array and leaves its inputs untouched", () => {
    const points = new Float32Array([1, 0, 0]);
    const placement: Placement = {
      position: new Vector3(1, 2, 3),
      quaternion: quarterTurn(),
      scale: 2,
    };
    const result = placePoints(points, placement);

    expect(result).not.toBe(points);
    expect(Array.from(points)).toEqual([1, 0, 0]);
    expect(placement.position.toArray()).toEqual([1, 2, 3]);
    expect(placement.scale).toBe(2);
    expect(placement.quaternion.equals(quarterTurn())).toBe(true);
  });

  it("returns an empty array for no points", () => {
    expect(placePoints(new Float32Array(0), identity())).toHaveLength(0);
  });

  it("throws RangeError when the length is not a multiple of 3", () => {
    expect(() => placePoints(new Float32Array(4), identity())).toThrow(
      RangeError,
    );
  });
});
