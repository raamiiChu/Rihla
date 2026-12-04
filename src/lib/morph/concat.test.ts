import { describe, expect, it } from "vitest";
import { concatPoints } from "./concat";

/** Points from a list of [x, y, z], for readable fixtures. */
const pointsOf = (...points: [number, number, number][]) =>
  new Float32Array(points.flat());

const A = pointsOf([0, 0, 0], [1, 0, 0]);
const B = pointsOf([5, 5, 0], [6, 5, 0], [6, 6, 0]);
const C = pointsOf([9, 9, 9]);

describe("concatPoints", () => {
  it("joins the parts in the order given", () => {
    expect(concatPoints([A, B, C]).points).toEqual(
      pointsOf(
        [0, 0, 0],
        [1, 0, 0],
        [5, 5, 0],
        [6, 5, 0],
        [6, 6, 0],
        [9, 9, 9],
      ),
    );
  });

  it("is as long as all the parts together", () => {
    expect(concatPoints([A, B, C]).points).toHaveLength(
      A.length + B.length + C.length,
    );
  });

  it("records where each part starts, as vertex indices", () => {
    // A has 2 points and B has 3, so C starts at vertex 5, not float 15.
    expect(concatPoints([A, B, C]).starts).toEqual([0, 2, 5]);
  });

  it("records where each part ends, exclusive like slice", () => {
    // C is the last vertex, 5, so it ends at 6.
    expect(concatPoints([A, B, C]).ends).toEqual([2, 5, 6]);
  });

  it("follows the order given, not any order of its own", () => {
    const { points, starts } = concatPoints([C, A]);
    expect(points).toEqual(pointsOf([9, 9, 9], [0, 0, 0], [1, 0, 0]));
    expect(starts).toEqual([0, 1]);
  });

  it("copies a single part into a new array", () => {
    const { points, starts } = concatPoints([B]);
    expect(points).toEqual(B);
    expect(points).not.toBe(B);
    expect(starts).toEqual([0]);
  });

  it("returns an empty line for no parts", () => {
    const { points, starts, ends } = concatPoints([]);
    expect(points).toHaveLength(0);
    expect(starts).toEqual([]);
    expect(ends).toEqual([]);
  });

  it("keeps an empty part's place, starting where the next one does", () => {
    const { points, starts, ends } = concatPoints([A, new Float32Array(), C]);
    expect(points).toEqual(pointsOf([0, 0, 0], [1, 0, 0], [9, 9, 9]));
    expect(starts).toEqual([0, 2, 2]);
    expect(ends).toEqual([2, 2, 3]);
  });

  it("leaves its parts untouched", () => {
    const copies = [A, B, C].map((part) => part.slice());
    const { points } = concatPoints([A, B, C]);
    points.fill(-1);
    expect([A, B, C]).toEqual(copies);
  });

  it("rejects a part that is not whole points", () => {
    expect(() => concatPoints([A, new Float32Array([1, 2])])).toThrow(
      RangeError,
    );
  });
});
