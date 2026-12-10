import { describe, expect, it } from "vitest";
import { transformPoints } from "./transform";

// Two points, (1, 2, 3) and (-1, 0, 0.5).
const POINTS = new Float32Array([1, 2, 3, -1, 0, 0.5]);

describe("transformPoints", () => {
  it("leaves the points as they are with no options", () => {
    expect(Array.from(transformPoints(POINTS, {}))).toEqual(Array.from(POINTS));
  });

  it("returns a new array and leaves the input untouched", () => {
    const input = new Float32Array(POINTS);
    const result = transformPoints(input, { scale: 2, offset: [1, 1, 1] });

    expect(result).not.toBe(input);
    expect(Array.from(input)).toEqual(Array.from(POINTS));
  });

  it("scales every axis by one number", () => {
    expect(Array.from(transformPoints(POINTS, { scale: 2 }))).toEqual([
      2, 4, 6, -2, 0, 1,
    ]);
  });

  it("scales each axis by its own factor", () => {
    expect(Array.from(transformPoints(POINTS, { scale: [2, 0.5, 0] }))).toEqual(
      [2, 1, 0, -2, 0, 0],
    );
  });

  it("mirrors with a negative factor", () => {
    expect(Array.from(transformPoints(POINTS, { scale: [-1, 1, 1] }))).toEqual([
      -1, 2, 3, 1, 0, 0.5,
    ]);
  });

  it("moves by the offset", () => {
    expect(
      Array.from(transformPoints(POINTS, { offset: [0.5, -1, 0] })),
    ).toEqual([1.5, 1, 3, -0.5, -1, 0.5]);
  });

  it("scales first, then moves", () => {
    // (1, 2, 3) × 2 + (1, 0, 0) is (3, 4, 6), not (1 + 1) × 2 = 4 in x.
    expect(
      Array.from(
        transformPoints(POINTS, { scale: 2, offset: [1, 0, 0] }),
      ).slice(0, 3),
    ).toEqual([3, 4, 6]);
  });

  it("returns an empty array for no points", () => {
    expect(transformPoints(new Float32Array(0), { scale: 2 })).toHaveLength(0);
  });

  it("throws a RangeError when the length is not a multiple of 3", () => {
    expect(() => transformPoints(new Float32Array(4), {})).toThrow(RangeError);
  });

  it.each([
    { name: "scale NaN", options: { scale: Number.NaN } },
    {
      name: "a per-axis scale of Infinity",
      options: { scale: [1, Number.POSITIVE_INFINITY, 1] as const },
    },
    {
      name: "an offset of NaN",
      options: { offset: [0, 0, Number.NaN] as const },
    },
  ])("throws a RangeError for $name", ({ options }) => {
    expect(() => transformPoints(POINTS, options)).toThrow(RangeError);
  });
});
